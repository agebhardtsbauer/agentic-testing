import Anthropic from "@anthropic-ai/sdk";
import { parseJSON } from "../parse-json.js";
import { accumulateUsage, type TokenUsage } from "../logger.js";

export interface TestScenario {
  url: string;
  title: string;
  goal: string;
  steps: string[];
  expectedOutcome: string;
}

export async function analyzeRequirements(
  client: Anthropic,
  requirements: string,
  url: string,
  usage: TokenUsage
): Promise<TestScenario> {
  const model = process.env.MODEL_NAME ?? "claude-haiku-4-5-20251001";

  const response = await client.messages.create({
    model,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a QA analyst. Analyze the following feature requirements and extract a structured test scenario.

URL to test: ${url}

Requirements:
${requirements}

Respond with ONLY a JSON object matching this shape (no markdown, no explanation):
{
  "url": "<the URL to test>",
  "title": "<short test title>",
  "goal": "<one sentence: what this test proves>",
  "steps": ["<step 1>", "<step 2>", ...],
  "expectedOutcome": "<what should be true if the test passes>"
}`,
      },
    ],
  });

  accumulateUsage(usage, response);

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return parseJSON<TestScenario>(text);
}
