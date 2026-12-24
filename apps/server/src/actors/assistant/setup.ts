import { createHttpClient } from '@kronaut/egress';
import type { Logger } from 'pino';
import type { AssistantConfig } from '../../base/config/assistant-config.ts';
import { AI_EGRESS, createAnthropicModel } from './model/anthropic.ts';
import type { Model } from './model/model.ts';

export interface AssistantSetup {
  readonly model: Model;
  readonly monthlyCapUsd: number | null;
  readonly timeLimitMs?: number;
}

export function setUpAssistant(
  config: AssistantConfig | null,
  logger: Logger,
): AssistantSetup | null {
  if (config === null) return null;
  const { apiKey, model, monthlyCapUsd } = config;
  if (model === null) {
    logger.warn('the assistant is off until KRONAUT_AI_MODEL names a model');
    return null;
  }
  if (monthlyCapUsd === null) {
    logger.warn('the assistant has no monthly spending cap; set KRONAUT_AI_MONTHLY_CAP_USD');
  }
  const http = createHttpClient(AI_EGRESS);
  return { model: createAnthropicModel({ apiKey, model, http }), monthlyCapUsd };
}
