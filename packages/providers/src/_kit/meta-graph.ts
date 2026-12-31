import {
  type BaseContext,
  ProviderFailure,
  type ProviderHttpResponse,
  type StepEffect,
} from '@kronaut/core';
import * as z from 'zod';
import { permanent, transient } from './failure.ts';
import { readJson, retryAfter, send, tryJson } from './http.ts';

const RATE_LIMIT_FALLBACK_MS = 60 * 60 * 1000;
export const RATE_LIMIT_CODES = new Set([4, 17, 32, 613]);
export const TOKEN_INVALID = 190;
const PASSING_CODES = new Set([1, 2]);
const APP_LIMIT = 341;
const SUBCODES_REVOKED = new Set([458, 460, 467]);
const SUBCODES_USER_FIXABLE = new Set([459, 464]);

export const longLivedToken = z.looseObject({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
});

const graphError = z.looseObject({
  error: z.looseObject({
    code: z.number().int().optional(),
    error_subcode: z.number().int().optional(),
  }),
});

export interface GraphErrorCodes {
  readonly code?: number;
  readonly subcode?: number;
}

export function graphErrorCodes(body: unknown): GraphErrorCodes {
  const parsed = graphError.safeParse(body);
  if (!parsed.success) return {};
  const { code, error_subcode: subcode } = parsed.data.error;
  return {
    ...(code === undefined ? {} : { code }),
    ...(subcode === undefined ? {} : { subcode }),
  };
}

export function graphErrorDetail({ code, subcode }: GraphErrorCodes): string | undefined {
  return code === undefined ? undefined : `${code}${subcode === undefined ? '' : `/${subcode}`}`;
}

export function graphFailureFrom(
  ctx: BaseContext,
  response: ProviderHttpResponse,
  codes: GraphErrorCodes,
): ProviderFailure {
  const { code, subcode } = codes;
  if (code === TOKEN_INVALID) {
    if (subcode !== undefined && SUBCODES_REVOKED.has(subcode))
      return new ProviderFailure({ kind: 'auth_revoked' });
    if (subcode !== undefined && SUBCODES_USER_FIXABLE.has(subcode))
      return permanent('user_action_required', `${code}/${subcode}`);
    if (subcode === 492) return permanent('account_role_missing', `${code}/${subcode}`);
    return new ProviderFailure({ kind: 'auth_expired' });
  }
  if (response.status === 429 || (code !== undefined && RATE_LIMIT_CODES.has(code))) {
    return new ProviderFailure({
      kind: 'rate_limited',
      scope: code === 4 ? 'app' : 'account',
      resetAt: retryAfter(response.headers, ctx.now(), RATE_LIMIT_FALLBACK_MS),
    });
  }
  return permanent('graph_error', graphErrorDetail(codes));
}

// Meta sends its passing errors with a 4xx status too. Only a plain read says so: a token exchange keeps its own reading.
function readFailure(
  ctx: BaseContext,
  response: ProviderHttpResponse,
  codes: GraphErrorCodes,
): ProviderFailure | undefined {
  const { code } = codes;
  if (code === undefined) return undefined;
  if (PASSING_CODES.has(code))
    return new ProviderFailure({ kind: 'transient', detail: graphErrorDetail(codes) ?? '' });
  // 80000 to 80014 are the limits per use case: one for Pages, one for Instagram and so on.
  if (code !== APP_LIMIT && (code < 80_000 || code > 80_014)) return undefined;
  return new ProviderFailure({
    kind: 'rate_limited',
    scope: code === APP_LIMIT ? 'app' : 'account',
    resetAt: retryAfter(response.headers, ctx.now(), RATE_LIMIT_FALLBACK_MS),
  });
}

async function graphFailure(
  ctx: BaseContext,
  effect: StepEffect,
  response: ProviderHttpResponse,
): Promise<ProviderFailure> {
  if (response.status >= 500) return transient(response.status);
  const codes = graphErrorCodes(await tryJson(response));
  const passing = effect === 'none' ? readFailure(ctx, response, codes) : undefined;
  return passing ?? graphFailureFrom(ctx, response, codes);
}

export async function graphGet<T>(
  ctx: BaseContext,
  effect: StepEffect,
  url: URL,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await send(ctx, effect, url, { headers: { accept: 'application/json' } });
  if (response.status !== 200) throw await graphFailure(ctx, effect, response);
  return readJson(response, schema, effect);
}
