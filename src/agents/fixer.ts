import Anthropic from "@anthropic-ai/sdk";
import { PlaywrightMCPClient } from "../mcp-client.js";
import { accumulateUsage, type TokenUsage } from "../logger.js";

export async function fixTest(
  client: Anthropic,
  mcp: PlaywrightMCPClient,
  url: string,
  testCode: string,
  errorOutput: string,
  usage: TokenUsage
): Promise<string> {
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

  const systemPrompt = `You are a Playwright test engineer fixing a failing test.
Use the browser tools to navigate the page, observe the real elements, and identify the correct selectors.
Once you have verified what is actually on the page, output ONLY the fixed TypeScript test code with no markdown fences and no explanation.`;

  const userPrompt = `This Playwright test is failing. Navigate the page to find the correct selectors, then output the fixed test.

## Failing test
\`\`\`typescript
${testCode}
\`\`\`

## Error output
\`\`\`
${errorOutput}
\`\`\`

Start at: ${url}

Navigate through the flow, take snapshots to observe real element labels and roles, then rewrite the broken locators. Output only the fixed TypeScript code when done.`;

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

      console.log(`  Fixed in ${iterations} iterations`);
      return finalText
        .replace(/^```(?:typescript|ts)?\s*/i, "")
        .replace(/\s*```\s*$/, "")
        .trim();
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

  throw new Error(`Fixer exceeded ${MAX_ITERATIONS} iterations`);
}
