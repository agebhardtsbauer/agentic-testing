import Anthropic from "@anthropic-ai/sdk";
import { accumulateUsage, type TokenUsage } from "../logger.js";
import type { TestScenario } from "./analyzer.js";
import type { PageMap } from "./mapper.js";

export async function writeTest(
  client: Anthropic,
  scenario: TestScenario,
  pageMap: PageMap,
  usage: TokenUsage
): Promise<string> {
  const model = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are a Playwright test engineer. Write a complete, runnable Playwright test in TypeScript.

Test scenario:
${JSON.stringify(scenario, null, 2)}

Available page elements (use these selectors — do not invent others):
${JSON.stringify(pageMap.elements, null, 2)}

Requirements:
- Use @playwright/test (import { test, expect } from '@playwright/test')
- Use the exact selectors from the page map above
- Follow the steps in the scenario exactly
- Assert the expected outcome at the end
- Add a brief comment above each logical step
- Do NOT use page.waitForTimeout — use proper await/expect assertions instead
- The test must be self-contained and runnable with: npx playwright test

Respond with ONLY the TypeScript code. No markdown fences, no explanation.`,
      },
    ],
  });

  accumulateUsage(usage, response);

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return text;
}

export async function writeTestFromSnapshot(
  client: Anthropic,
  scenario: TestScenario,
  snapshot: string,
  usage: TokenUsage
): Promise<string> {
  const model = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are a Playwright test engineer. Write a complete, runnable Playwright test in TypeScript.

Test scenario:
${JSON.stringify(scenario, null, 2)}

Accessibility tree snapshot of the page at initial load (single snapshot — no step-by-step exploration was performed):
\`\`\`
${snapshot}
\`\`\`

Requirements:
- Use @playwright/test (import { test, expect } from '@playwright/test')
- Derive selectors from the accessibility snapshot above — roles, names, labels you can see
- Follow the steps in the scenario exactly
- Assert the expected outcome at the end
- Add a brief comment above each logical step
- Do NOT use page.waitForTimeout — use proper await/expect assertions instead
- The test must be self-contained and runnable with: npx playwright test

Respond with ONLY the TypeScript code. No markdown fences, no explanation.`,
      },
    ],
  });

  accumulateUsage(usage, response);

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return text;
}

export async function writeTestFromHTML(
  client: Anthropic,
  scenario: TestScenario,
  html: string,
  usage: TokenUsage
): Promise<string> {
  const model = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";

  // Truncate to avoid token limits — naive mode gets raw, unfiltered HTML
  const truncated = html.length > 40_000 ? html.slice(0, 40_000) + "\n<!-- truncated -->" : html;

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are a Playwright test engineer. Write a complete, runnable Playwright test in TypeScript.

Test scenario:
${JSON.stringify(scenario, null, 2)}

Raw page HTML (use this to infer selectors — no accessibility-tree grounding was performed):
\`\`\`html
${truncated}
\`\`\`

Requirements:
- Use @playwright/test (import { test, expect } from '@playwright/test')
- Infer selectors from the HTML above — ids, classes, data attributes, visible text
- Follow the steps in the scenario exactly
- Assert the expected outcome at the end
- Add a brief comment above each logical step
- Do NOT use page.waitForTimeout — use proper await/expect assertions instead
- The test must be self-contained and runnable with: npx playwright test

Respond with ONLY the TypeScript code. No markdown fences, no explanation.`,
      },
    ],
  });

  accumulateUsage(usage, response);

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return text;
}
