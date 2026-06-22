import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve, basename } from "path";
import { spawnSync } from "child_process";
import { PlaywrightMCPClient } from "./mcp-client.js";
import { analyzeRequirements } from "./agents/analyzer.js";
import { buildPageMap } from "./agents/mapper.js";
import { writeTest, writeTestFromHTML, writeTestFromSnapshot } from "./agents/writer.js";
import { fixTest } from "./agents/fixer.js";
import {
  makeRunLog,
  writeRunLog,
  estimateCost,
  type TokenUsage,
} from "./logger.js";

const MAX_FIX_ATTEMPTS = 10;

function runTest(testFile: string): { passed: boolean; output: string } {
  const result = spawnSync(
    "npx",
    ["playwright", "test", testFile, "--reporter=list"],
    { encoding: "utf-8", timeout: 60000 }
  );
  const output = (result.stdout ?? "") + (result.stderr ?? "");
  return { passed: result.status === 0, output };
}

function parseArgs(): { url: string; req: string; mode: "naive" | "snapshot" | "grounded" } {
  const args = process.argv.slice(2);
  const urlIdx  = args.indexOf("--url");
  const reqIdx  = args.indexOf("--req");
  const modeIdx = args.indexOf("--mode");

  if (urlIdx === -1 || reqIdx === -1) {
    console.error("Usage: tsx src/pipeline.ts --url <url> --req <requirements-file> [--mode naive|grounded]");
    process.exit(1);
  }

  const rawMode = modeIdx !== -1 ? args[modeIdx + 1] : "grounded";
  if (rawMode !== "naive" && rawMode !== "snapshot" && rawMode !== "grounded") {
    console.error("--mode must be 'naive', 'snapshot', or 'grounded'");
    process.exit(1);
  }

  return { url: args[urlIdx + 1], req: args[reqIdx + 1], mode: rawMode };
}

async function fetchHTML(url: string): Promise<string> {
  const res = await fetch(url);
  return res.text();
}

function extractText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((c): c is { type: string; text: string } => c.type === "text")
      .map((c) => c.text)
      .join("\n");
  }
  return String(content);
}

async function main() {
  const { url, req, mode } = parseArgs();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY is not set");
    process.exit(1);
  }

  const model    = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";
  const requirements = readFileSync(resolve(req), "utf-8");
  const stem     = basename(req).replace(/\.[^.]+$/, "");

  mkdirSync("artifacts", { recursive: true });
  mkdirSync("tests",     { recursive: true });

  const anthropic = new Anthropic({ apiKey });

  const usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };
  const startMs = Date.now();
  let passed = false;
  let fixAttempts = 0;
  let lastError: string | undefined;

  console.log(`\nMode: ${mode} | Model: ${model}`);

  // ── Step 1: Analyze requirements ────────────────────────────────────────────
  console.log("\n[1/3] Analyzing requirements...");
  const scenario = await analyzeRequirements(anthropic, requirements, url, usage);
  writeFileSync(`artifacts/${stem}.scenario.json`, JSON.stringify(scenario, null, 2));
  console.log(`  Scenario: "${scenario.title}"`);
  console.log(`  Goal: ${scenario.goal}`);

  // ── Step 2: Build context (mode-dependent) ───────────────────────────────────
  let testCode: string;

  if (mode === "naive") {
    console.log("\n[2/3] Fetching raw HTML (naive mode — no browser)...");
    const html = await fetchHTML(url);
    console.log(`  HTML length: ${html.length} chars`);

    console.log("\n[3/3] Writing Playwright test from raw HTML...");
    testCode = await writeTestFromHTML(anthropic, scenario, html, usage);

  } else if (mode === "snapshot") {
    console.log("\n[2/3] Taking single accessibility-tree snapshot (snapshot mode)...");
    const mcp = new PlaywrightMCPClient();
    await mcp.connect();
    try {
      await mcp.callTool("browser_navigate", { url });
      const snapshotResult = await mcp.callTool("browser_snapshot", {});
      const snapshotText = extractText(snapshotResult);
      console.log(`  Snapshot length: ${snapshotText.length} chars`);

      console.log("\n[3/3] Writing Playwright test from snapshot...");
      testCode = await writeTestFromSnapshot(anthropic, scenario, snapshotText, usage);
    } finally {
      await mcp.disconnect();
    }

  } else {
    console.log("\n[2/3] Building page map (grounded mode)...");
    const mcp = new PlaywrightMCPClient();
    await mcp.connect();
    let pageMap;
    try {
      pageMap = await buildPageMap(anthropic, mcp, scenario, usage);
      pageMap.elements ??= [];
      writeFileSync(`artifacts/${stem}.pagemap.json`, JSON.stringify(pageMap, null, 2));
      console.log(`  Found ${pageMap.elements.length} relevant elements`);
    } finally {
      await mcp.disconnect();
    }

    console.log("\n[3/3] Writing Playwright test...");
    testCode = await writeTest(anthropic, scenario, pageMap, usage);
  }

  const testFile = `tests/${stem}.spec.ts`;
  writeFileSync(testFile, testCode);
  console.log(`  Written to ${testFile}`);

  // ── Step 4: Run and self-heal ────────────────────────────────────────────────
  for (let attempt = 1; attempt <= MAX_FIX_ATTEMPTS + 1; attempt++) {
    const label =
      attempt === 1
        ? "\n[4/?] Running test..."
        : `\n[4/?] Fix attempt ${attempt - 1}/${MAX_FIX_ATTEMPTS}...`;
    console.log(label);
    const { passed: p, output } = runTest(testFile);

    if (p) {
      passed = true;
      console.log("  Test passed.");
      break;
    }

    lastError = output;
    console.log("  Test failed.");

    if (attempt > MAX_FIX_ATTEMPTS) {
      console.log(`  Reached max fix attempts (${MAX_FIX_ATTEMPTS}). Review ${testFile} manually.`);
      console.log("\nLast error output:\n" + output);
      break;
    }

    fixAttempts++;
    console.log("  Invoking fixer agent...");
    const fixMcp = new PlaywrightMCPClient();
    await fixMcp.connect();
    try {
      testCode = await fixTest(anthropic, fixMcp, scenario.url, testCode, output, usage);
    } finally {
      await fixMcp.disconnect();
    }
    writeFileSync(testFile, testCode);
    console.log(`  Updated ${testFile}`);
  }

  // ── Log run ──────────────────────────────────────────────────────────────────
  const log = makeRunLog({
    flow: stem,
    mode,
    model,
    pass: passed,
    fix_attempts: fixAttempts,
    input_tokens:  usage.inputTokens,
    output_tokens: usage.outputTokens,
    cost_usd:      estimateCost(model, usage),
    latency_ms:    Date.now() - startMs,
    error:         lastError,
  });
  writeRunLog(log);

  console.log(`\n── Run summary ──────────────────────────────────`);
  console.log(`  Pass:          ${log.pass}`);
  console.log(`  Fix attempts:  ${log.fix_attempts}`);
  console.log(`  Tokens:        ${log.input_tokens} in / ${log.output_tokens} out`);
  console.log(`  Est. cost:     $${log.cost_usd.toFixed(4)}`);
  console.log(`  Latency:       ${(log.latency_ms / 1000).toFixed(1)}s`);
  console.log(`  Logged to:     logs/runs.jsonl`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
