import {
  type BaseContext,
  type ProviderError,
  ProviderFailure,
  type StepEffect,
} from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { toProviderFailure, unexpectedResponse } from '../_kit/failure.ts';
import { send, tryJson } from '../_kit/http.ts';
import { type FilePart, type MultipartBody, multipartFiles } from '../_kit/multipart.ts';
import type { PublicRefusal } from '../_kit/public-refusal.ts';
import { failureForStatus } from '../_kit/status-failure.ts';
import { uploadTimeoutMs } from './upload-timeout.ts';

const API = 'https://api.telegram.org';
const TOKEN = /^\d{1,20}:[A-Za-z0-9_-]{1,128}$/;
const CHAT_NOT_FOUND = /chat not found/i;
const RATE_LIMIT_FALLBACK_SECONDS = 60;

const PUBLIC_REFUSALS: readonly PublicRefusal[] = [
  {
    kind: 'rate_limited',
    status: 429,
    basis: {
      kind: 'unverified',
      question: 'TG2 (pf:501) ties flood control to retry_after: does a 429 write nothing?',
    },
  },
];

const envelope = z.looseObject({
  ok: z.boolean().optional(),
  result: z.unknown().optional(),
  description: z.string().optional(),
  parameters: z.looseObject({ retry_after: z.number().int().nonnegative().optional() }).optional(),
});
type Envelope = z.infer<typeof envelope>;

export interface BotCall {
  readonly token: string;
  readonly method: string;
  readonly params: Readonly<Record<string, unknown>>;
  readonly effect: StepEffect;
  readonly files?: readonly FilePart[];
}

export function botToken(token: string | undefined): string {
  if (token === undefined || token === '') {
    throw new ProviderFailure({ kind: 'app_config', code: 'bot_token_missing' });
  }
  if (!TOKEN.test(token))
    throw new ProviderFailure({ kind: 'app_config', code: 'bot_token_invalid' });
  return token;
}

function botUrl(token: string, method: string): URL {
  return new URL(`${API}/bot${botToken(token)}/${method}`);
}

function knownError(status: number, description: string): ProviderError | undefined {
  if (status === 401 || status === 404) return { kind: 'app_config', code: 'bot_token_invalid' };
  if (status === 403) return { kind: 'auth_revoked' };
  if (status === 400 && CHAT_NOT_FOUND.test(description)) return { kind: 'auth_revoked' };
  return undefined;
}

function telegramError(
  status: number,
  body: Envelope,
  effect: StepEffect,
  now: Temporal.Instant,
): ProviderError {
  const seconds = body.parameters?.retry_after ?? RATE_LIMIT_FALLBACK_SECONDS;
  return failureForStatus(status, effect, {
    known: () => knownError(status, body.description ?? ''),
    publicRefusals: PUBLIC_REFUSALS,
    rateLimited: () => ({ kind: 'rate_limited', scope: 'account', resetAt: now.add({ seconds }) }),
    clientError: () => ({ kind: 'permanent', code: 'request_rejected', detail: `http_${status}` }),
  });
}

function encode({ params, files }: BotCall): MultipartBody | { type: string; body: string } {
  if (files === undefined) return { type: 'application/json', body: JSON.stringify(params) };
  const fields = Object.entries(params).map(([name, value]): [string, string] => [
    name,
    typeof value === 'string' ? value : JSON.stringify(value),
  ]);
  return multipartFiles(Object.fromEntries(fields), files);
}

async function request<T>(ctx: BaseContext, call: BotCall, schema: z.ZodType<T>): Promise<T> {
  const { type, body: payload } = encode(call);
  const response = await send(ctx, call.effect, botUrl(call.token, call.method), {
    method: 'POST',
    headers: { 'content-type': type, accept: 'application/json' },
    body: payload,
    ...(call.files === undefined ? {} : { timeoutMs: uploadTimeoutMs(payload.length) }),
  });
  const body = envelope.safeParse(await tryJson(response)).data ?? {};
  if (response.status < 200 || response.status > 299) {
    throw new ProviderFailure(telegramError(response.status, body, call.effect, ctx.now()));
  }
  const result = body.ok === true ? schema.safeParse(body.result) : undefined;
  if (result?.success !== true) throw unexpectedResponse(call.effect);
  return result.data;
}

// The request URL carries the bot token, so no egress cause chain may travel with a failure.
export async function callBot<T>(
  ctx: BaseContext,
  call: BotCall,
  schema: z.ZodType<T>,
): Promise<T> {
  try {
    return await request(ctx, call, schema);
  } catch (error) {
    throw new ProviderFailure(toProviderFailure(error, call.effect).error);
  }
}
