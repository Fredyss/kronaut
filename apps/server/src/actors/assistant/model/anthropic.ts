import Anthropic from '@anthropic-ai/sdk';
import { EgressError, type EgressPolicy, type HttpClient } from '@kronaut/egress';
import * as z from 'zod';
import type { AiModel } from '../../../base/config/assistant-config.ts';
import {
  type Cost,
  type FailureReason,
  type Model,
  type ModelResult,
  type Prompt,
  TIME_LIMIT_MS,
} from './model.ts';
import { costOf, MAX_OUTPUT_TOKENS, mostOf } from './prices.ts';

export const AI_EGRESS: EgressPolicy = {
  allowedHosts: ['api.anthropic.com'],
  maxResponseBytes: 1024 * 1024,
  timeoutMs: TIME_LIMIT_MS,
  maxRedirects: 0,
};

const ORIGIN = 'https://api.anthropic.com';
const EFFORT = 'medium';
const NOTHING_SENT: ReadonlySet<string> = new Set(['dns_failure', 'blocked_address']);
const CAUSE_DEPTH = 5;
const OVERLOADED = 529;

const STOPPED: Readonly<Record<string, FailureReason>> = {
  refusal: 'declined',
  max_tokens: 'too_much',
};

const Usage = z.object({
  input_tokens: z.number().int().nonnegative(),
  output_tokens: z.number().int().nonnegative(),
  cache_creation_input_tokens: z.number().int().nonnegative().nullish(),
  cache_read_input_tokens: z.number().int().nonnegative().nullish(),
});

const Reply = z.object({
  stop_reason: z.string().nullable(),
  content: z.array(z.looseObject({ type: z.string(), text: z.unknown().optional() })),
  usage: z.unknown().optional(),
});

export interface AnthropicOptions {
  readonly apiKey: string;
  readonly model: AiModel;
  readonly http: HttpClient;
}

// The SDK adds headers from environment variables of its own, so only the ones listed here go out.
function guardedFetch(apiKey: string, http: HttpClient): HttpClient['fetch'] {
  return async (_input, init) => {
    const version = new Headers(init?.headers).get('anthropic-version');
    return await http.fetch(`${ORIGIN}/v1/messages`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'x-api-key': apiKey,
        ...(version === null ? {} : { 'anthropic-version': version }),
      },
      ...(init?.body === undefined ? {} : { body: init.body }),
      ...(init?.signal === undefined ? {} : { signal: init.signal }),
    });
  };
}

function request(model: AiModel, { system, input, schema }: Prompt, images: readonly Uint8Array[]) {
  return {
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    system,
    output_config: {
      effort: EFFORT,
      format: { type: 'json_schema', schema: { ...schema } },
    },
    messages: [
      {
        role: 'user',
        content: [
          ...images.map((bytes) => ({
            type: 'image' as const,
            source: {
              type: 'base64' as const,
              media_type: 'image/webp' as const,
              data: Buffer.from(bytes).toString('base64'),
            },
          })),
          { type: 'text', text: input },
        ],
      },
    ],
  } satisfies Anthropic.MessageCreateParamsNonStreaming;
}

function readCost(model: AiModel, usage: unknown): Cost {
  const read = Usage.safeParse(usage);
  if (!read.success) return 'unknown';
  const { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens } =
    read.data;
  const tokens = {
    input: input_tokens + (cache_creation_input_tokens ?? 0) + (cache_read_input_tokens ?? 0),
    output: output_tokens,
  };
  return { microUsd: costOf(model, tokens), tokens };
}

function readAnswer(content: z.infer<typeof Reply>['content']): unknown {
  const text = content.findLast(({ type }) => type === 'text')?.text;
  if (typeof text !== 'string') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function readReply(model: AiModel, message: unknown): ModelResult {
  const reply = Reply.safeParse(message);
  if (!reply.success) return { reason: 'busy', cost: 'unknown', cause: 'unreadable' };
  const { stop_reason, content, usage } = reply.data;
  const cost = readCost(model, usage);
  if (stop_reason !== 'end_turn') {
    const reason = STOPPED[stop_reason ?? ''] ?? 'unusable';
    return { reason, cost, cause: 'stopped' };
  }
  const answer = readAnswer(content);
  if (answer === undefined) return { reason: 'unusable', cost, cause: 'no_json' };
  return { answer, cost, cause: 'answered' };
}

function egressCode(error: unknown): string | null {
  let current = error;
  for (let depth = 0; depth < CAUSE_DEPTH && current instanceof Error; depth += 1) {
    if (current instanceof EgressError) return current.code;
    current = current.cause;
  }
  return null;
}

// Only kinds and status numbers leave this function: the company's error text can repeat the prompt.
function readError(error: unknown): ModelResult {
  const status: unknown = error instanceof Anthropic.APIError ? error.status : undefined;
  if (typeof status !== 'number') {
    const late = error instanceof Anthropic.APIConnectionTimeoutError;
    const code = late ? 'timeout' : egressCode(error);
    const cost = code !== null && NOTHING_SENT.has(code) ? 'nothing' : 'unknown';
    return { reason: 'busy', cost, cause: code ?? 'unreadable' };
  }
  const cause = `http_${status}`;
  if (status === 429 || status === OVERLOADED) return { reason: 'busy', cost: 'nothing', cause };
  if (status >= 400 && status < 500) return { reason: 'not_working', cost: 'nothing', cause };
  return { reason: 'busy', cost: 'unknown', cause };
}

export function createAnthropicModel({ apiKey, model, http }: AnthropicOptions): Model {
  const client = new Anthropic({
    apiKey,
    authToken: null,
    baseURL: ORIGIN,
    fetch: guardedFetch(apiKey, http),
    maxRetries: 0,
    timeout: TIME_LIMIT_MS,
    logLevel: 'off',
    openTelemetry: false,
  });
  return {
    name: model,
    most: (prompt) => mostOf(model, prompt),
    ask: async (prompt, images, signal) => {
      try {
        const params = request(model, prompt, images);
        return readReply(model, await client.messages.create(params, { signal }));
      } catch (error) {
        if (signal.aborted) return { reason: 'too_much', cost: 'unknown', cause: 'time_limit' };
        return readError(error);
      }
    },
  };
}
