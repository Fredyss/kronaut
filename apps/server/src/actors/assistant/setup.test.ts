import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import type { AssistantConfig } from '../../base/config/assistant-config.ts';
import { setUpAssistant } from './setup.ts';

const KEY = 'sk-CANARY-assistant-4f1b';
const FULL: AssistantConfig = { apiKey: KEY, model: 'claude-sonnet-5-6', monthlyCapUsd: 50 };

function ready(config: AssistantConfig | null) {
  const lines: string[] = [];
  const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  return { ready: setUpAssistant(config, logger) !== null, log: lines.join('') };
}

describe('setUpAssistant', () => {
  it('is off and quiet without a key', () => {
    expect(ready(null)).toEqual({ ready: false, log: '' });
  });

  it('is off with a key and no model, and says so', () => {
    const result = ready({ ...FULL, model: null });
    expect(result.ready).toBe(false);
    expect(result.log).toContain('KRONAUT_AI_MODEL');
  });

  it('is on without a cap, and warns', () => {
    const result = ready({ ...FULL, monthlyCapUsd: null });
    expect(result.ready).toBe(true);
    expect(result.log).toContain('KRONAUT_AI_MONTHLY_CAP_USD');
  });

  it('is on and quiet with a cap, 0 included, and never logs the key (SEC-01)', () => {
    expect(ready(FULL)).toEqual({ ready: true, log: '' });
    expect(ready({ ...FULL, monthlyCapUsd: 0 })).toEqual({ ready: true, log: '' });
    expect(ready({ ...FULL, model: null, monthlyCapUsd: null }).log).not.toContain(KEY);
  });
});
