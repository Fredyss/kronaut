import { type BaseContext, ProviderFailure, type StepEffect } from '@kronaut/core';
import * as z from 'zod';
import { bodyText, isSuccess } from '../_kit/call.ts';
import { unexpectedResponse } from '../_kit/failure.ts';
import { send } from '../_kit/http.ts';
import { apiError, safeCode } from './errors.ts';

export const API_BASE = 'https://open.tiktokapis.com/v2';

const envelope = z.looseObject({
  data: z.unknown().optional(),
  error: z.looseObject({ code: z.unknown().optional() }).optional(),
});

type Reviver = (key: string, value: unknown, context?: { readonly source?: string }) => unknown;
const parseWith = JSON.parse as (text: string, reviver: Reviver) => unknown;

// TikTok ids are int64 and pass 2^53, so a plain JSON.parse would round them; keep their source text.
function keepLargeIntegers(_key: string, value: unknown, context?: { readonly source?: string }) {
  if (typeof value !== 'number' || Number.isSafeInteger(value)) return value;
  const source = context?.source;
  return source !== undefined && /^\d{1,32}$/.test(source) ? source : value;
}

export function parseLossless(text: string): unknown {
  try {
    return parseWith(text, keepLargeIntegers);
  } catch {
    return undefined;
  }
}

export interface ApiRequest<T> {
  readonly path: string;
  readonly token: string;
  readonly body?: unknown;
  readonly query?: string;
  readonly schema: z.ZodType<T>;
}

export async function callApi<T>(
  ctx: BaseContext,
  effect: StepEffect,
  request: ApiRequest<T>,
): Promise<T> {
  const url = `${API_BASE}${request.path}${request.query === undefined ? '' : `?${request.query}`}`;
  const response = await send(ctx, effect, url, {
    method: request.query === undefined ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${request.token}`,
      ...(request.query === undefined ? { 'Content-Type': 'application/json; charset=UTF-8' } : {}),
    },
    ...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
  });
  const { status, headers } = response;
  const parsed = envelope.safeParse(parseLossless(await bodyText(response)));
  if (!parsed.success && isSuccess(status)) throw unexpectedResponse(effect, parsed.error);
  const raw = parsed.data?.error?.code;
  if (!isSuccess(status) || (raw !== undefined && raw !== 'ok')) {
    const reply = { status, headers, code: safeCode(raw) };
    throw new ProviderFailure(apiError(reply, effect, ctx.now()));
  }
  const data = request.schema.safeParse(parsed.data?.data);
  if (!data.success) throw unexpectedResponse(effect, data.error);
  return data.data;
}
