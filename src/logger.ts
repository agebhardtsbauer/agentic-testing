import { appendFileSync, mkdirSync } from "fs";
import { randomUUID } from "crypto";

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface RunLog {
  timestamp: string;
  run_id: string;
  flow: string;
  mode: "naive" | "snapshot" | "grounded";
  model: string;
  pass: boolean;
  fix_attempts: number;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  latency_ms: number;
  error?: string;
}

// Prices in USD per million tokens — update from https://www.anthropic.com/pricing as needed
const MODEL_PRICES: Record<string, { input: number; output: number }> = {
  "claude-haiku-4-5-20251001": { input: 0.80, output: 4.00 },
  "claude-sonnet-4-6":         { input: 3.00, output: 15.00 },
};

export function estimateCost(model: string, usage: TokenUsage): number {
  const price = MODEL_PRICES[model] ?? { input: 3.00, output: 15.00 };
  return (usage.inputTokens / 1_000_000) * price.input +
         (usage.outputTokens / 1_000_000) * price.output;
}

export function accumulateUsage(acc: TokenUsage, response: { usage: { input_tokens: number; output_tokens: number } }) {
  acc.inputTokens += response.usage.input_tokens;
  acc.outputTokens += response.usage.output_tokens;
}

export function writeRunLog(log: RunLog) {
  mkdirSync("logs", { recursive: true });
  appendFileSync("logs/runs.jsonl", JSON.stringify(log) + "\n", "utf-8");
}

export function makeRunLog(
  partial: Omit<RunLog, "timestamp" | "run_id">
): RunLog {
  return { timestamp: new Date().toISOString(), run_id: randomUUID(), ...partial };
}
