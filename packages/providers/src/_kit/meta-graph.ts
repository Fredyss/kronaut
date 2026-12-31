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

const BUC_HEADER = 'x-business-use-case-usage';
const usage = z.record(
  z.string(),
  z.array(z.looseObject({ estimated_time_to_regain_access: z.number().optional() })),
);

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

export function regainMinutes(headers: Headers): number | undefined {
  const raw = headers.get(BUC_HEADER);
  if (raw === null) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const entries = usage.safeParse(parsed).data;
  if (entries === undefined) return undefined;
  const minutes = Object.values(entries)
    .flat()
    .map((entry) => entry.estimated_time_to_regain_access ?? 0);
  const longest = Math.max(0, ...minutes);
  return Number.isSafeInteger(longest) && longest > 0 ? longest : undefined;
}

// Only a plain read takes these as limits: a token exchange keeps its own reading.
function readLimit(
  ctx: BaseContext,
  response: ProviderHttpResponse,
  { code }: GraphErrorCodes,
): ProviderFailure | undefined {
  if (code === undefined) return undefined;
  // 80000 to 80014 are the limits per use case: one for Pages, one for Instagram and so on.
  if (code !== APP_LIMIT && (code < 80_000 || code > 80_014)) return undefined;
  const minutes = regainMinutes(response.headers);
  return new ProviderFailure({
    kind: 'rate_limited',
    scope: code === APP_LIMIT ? 'app' : 'account',
    resetAt:
      minutes === undefined
        ? retryAfter(response.headers, ctx.now(), RATE_LIMIT_FALLBACK_MS)
        : ctx.now().add({ minutes }),
  });
}

async function graphFailure(
  ctx: BaseContext,
  effect: StepEffect,
  response: ProviderHttpResponse,
): Promise<ProviderFailure> {
  if (response.status >= 500) return transient(response.status);
  const codes = graphErrorCodes(await tryJson(response));
  const limit = effect === 'none' ? readLimit(ctx, response, codes) : undefined;
  return limit ?? graphFailureFrom(ctx, response, codes);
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
