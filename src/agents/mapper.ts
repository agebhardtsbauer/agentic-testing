import Anthropic from "@anthropic-ai/sdk";
import { PlaywrightMCPClient } from "../mcp-client.js";
import { parseJSON } from "../parse-json.js";
import { accumulateUsage, type TokenUsage } from "../logger.js";
import type { TestScenario } from "./analyzer.js";

export interface PageElement {
  role: string;
  label: string;
  selector: string;
  description: string;
  step: number;
}

export interface PageMap {
  url: string;
  title: string;
  elements: PageElement[];
}

export async function buildPageMap(
  client: Anthropic,
  mcp: PlaywrightMCPClient,
  scenario: TestScenario,
  usage: TokenUsage
): Promise<PageMap> {
  const model = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";
  const mcpTools = await mcp.listTools();

  const BLOCKED_TOOLS = new Set(["browser_install", "browser_run_code"]);

  const anthropicTools: Anthropic.Tool[] = mcpTools
    .filter((t) => !BLOCKED_TOOLS.has(t.name))
    .map((t) => ({
      name: t.name,
      description: t.description ?? t.name,
      input_schema: t.inputSchema as Anthropic.Tool["input_schema"],
    }));

  const systemPrompt = `You are a Playwright test engineer exploring a web page to build a precise page map.
Your job is to navigate and interact with the page step-by-step, following the scenario below, and discover the REAL elements that exist at each step.

After fully exploring the page through all steps, output a JSON page map in this exact format (no markdown fences):
{
  "url": "<starting url>",
  "title": "<page title>",
  "elements": [
    {
      "role": "<ARIA role>",
      "label": "<exact visible label, placeholder, or aria-label from the snapshot>",
      "selector": "<Playwright selector: prefer page.getByRole() or page.getByLabel() or page.getByPlaceholder()>",
      "description": "<what this element does>",
      "step": <scenario step number this element is used in>
    }
  ]
}

Rules:
- Only include elements you actually observed in a snapshot — never guess
- Use the exact text/label you see in the accessibility tree
- For selectors, write them as Playwright expressions: page.getByRole('button', { name: 'Search' })
- Cover every interactive element needed to complete the scenario
- Take a snapshot after each interaction so you see what changed`;

  const userPrompt = `Navigate to ${scenario.url} and explore the page to complete this scenario step by step:

${scenario.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Expected outcome: ${scenario.expectedOutcome}

Start by navigating to the URL, then take a snapshot, then proceed through each step. Take a snapshot after each interaction. When you have explored all steps, output the JSON page map.`;

  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userPrompt },
  ];

  let iterations = 0;
  const MAX_ITERATIONS = 30;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const response = await client.messages.create({
      model,
      max_tokens: 8096,
      system: systemPrompt,
      tools: anthropicTools,
      messages,
    });

    accumulateUsage(usage, response);
    messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason === "end_turn") {
      const finalText = response.content
        .filter((b) => b.type === "text")
        .map((b) => (b as Anthropic.TextBlock).text)
        .join("\n");

      try {
        console.log(`  Explored page in ${iterations} iterations`);
        return parseJSON<PageMap>(finalText);
      } catch {
        console.log("  Output was not JSON — requesting reformat...");
        messages.push({
          role: "user",
          content:
            "Your last response was not valid JSON. Output ONLY the JSON page map object now — no prose, no markdown fences.",
        });
      }
    }

    if (response.stop_reason === "tool_use") {
      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        console.log(`  [browser] ${block.name}(${JSON.stringify(block.input)})`);

        const result = await mcp.callTool(
          block.name,
          block.input as Record<string, unknown>
        );

        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: result,
        });
      }

      messages.push({ role: "user", content: toolResults });
    }
  }

  throw new Error(`Mapper exceeded ${MAX_ITERATIONS} iterations without producing a page map`);
}
