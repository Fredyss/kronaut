import type { AiModel } from '../../../base/config/assistant-config.ts';
import type { Prompt, TokenUse } from './model.ts';

export const MAX_OUTPUT_TOKENS = 12_000;
export const IMAGE_MAX_SIDE = 1024;

const COMPANY_TOKENS = 4_000;
const IMAGE_PATCH = 28;
const IMAGE_TOKENS = Math.ceil(IMAGE_MAX_SIDE / IMAGE_PATCH) ** 2;

interface Price {
  readonly input: number;
  readonly output: number;
}

// Dollars per million tokens, so millionths of a dollar per token.
// https://platform.claude.com/docs/en/models/overview, checked 2026-12-23.
// Haiku's price is the one for prompts up to 100,000 tokens; a prompt here stays under that.
const PRICES: Readonly<Record<AiModel, Price>> = {
  'claude-opus-5-6': { input: 4, output: 20 },
  'claude-sonnet-5-6': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
};

export function costOf(model: AiModel, { input, output }: TokenUse): number {
  const price = PRICES[model];
  return Math.ceil(input * price.input + output * price.output);
}

export function mostOf(model: AiModel, { system, input, images }: Prompt): number {
  const text = Buffer.byteLength(system) + Buffer.byteLength(input);
  return costOf(model, {
    input: text + COMPANY_TOKENS + images * IMAGE_TOKENS,
    output: MAX_OUTPUT_TOKENS,
  });
}
