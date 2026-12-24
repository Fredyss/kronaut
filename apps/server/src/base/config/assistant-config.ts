import { ConfigError, type Env, envValue, type ReadFile } from './env.ts';

// Slice 2 of PRD-011 prices each of these; a model without a price can't be configured.
export const AI_MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'] as const;
export type AiModel = (typeof AI_MODELS)[number];

export interface AssistantConfig {
  readonly apiKey: string;
  readonly model: AiModel | null;
  readonly monthlyCapUsd: number | null;
}

function parseAiModel(value: string | undefined): AiModel | null {
  if (value === undefined) return null;
  const model = AI_MODELS.find((known) => known === value);
  if (model === undefined) {
    throw new ConfigError('KRONAUT_AI_MODEL', `must be one of ${AI_MODELS.join(', ')}`);
  }
  return model;
}

function parseAiCap(value: string | undefined): number | null {
  if (value === undefined) return null;
  if (!/^[0-9]{1,6}$/.test(value)) {
    throw new ConfigError(
      'KRONAUT_AI_MONTHLY_CAP_USD',
      'must be whole US dollars, from 0 to 999999',
    );
  }
  return Number(value);
}

// A wrong model or cap stops the start even without a key, so it isn't found only once the key is set.
export function parseAssistant(env: Env, readFile?: ReadFile): AssistantConfig | null {
  const model = parseAiModel(envValue(env, 'KRONAUT_AI_MODEL', readFile));
  const monthlyCapUsd = parseAiCap(envValue(env, 'KRONAUT_AI_MONTHLY_CAP_USD', readFile));
  const apiKey = envValue(env, 'KRONAUT_AI_API_KEY', readFile);
  return apiKey === undefined ? null : { apiKey, model, monthlyCapUsd };
}
