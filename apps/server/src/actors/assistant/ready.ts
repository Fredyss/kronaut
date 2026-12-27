import type { Logger } from 'pino';
import type { AssistantConfig } from '../../base/config/assistant-config.ts';

export function assistantReady(config: AssistantConfig | null, logger: Logger): boolean {
  if (config === null) return false;
  if (config.model === null) {
    logger.warn('the assistant is off until KRONAUT_AI_MODEL names a model');
    return false;
  }
  if (config.monthlyCapUsd === null) {
    logger.warn('the assistant has no monthly spending cap; set KRONAUT_AI_MONTHLY_CAP_USD');
  }
  return true;
}
