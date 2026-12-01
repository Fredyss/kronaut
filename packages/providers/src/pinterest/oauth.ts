import {
  type BaseContext,
  type IssuedCredentials,
  ProviderFailure,
  type RefreshInput,
} from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { isSuccess } from '../_kit/call.ts';
import { readJson } from '../_kit/http.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { appSecret, basicAuth, postForm, splitScopes } from '../_kit/oauth-token.ts';
import { API_BASE } from './endpoints.ts';
import { PINTEREST_SCOPES } from './manifest.ts';

export { API_BASE } from './endpoints.ts';

export const AUTHORIZE_URL = 'https://www.pinterest.com/oauth/';
const TOKEN_URL = `${API_BASE}/oauth/token`;
export const SCOPES = PINTEREST_SCOPES;

export const pinterestCredentials = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type PinterestCredentials = z.infer<typeof pinterestCredentials>;

const tokenResponse = z.looseObject({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  scope: z.string().optional(),
  refresh_token: z.string().min(1).optional(),
  refresh_token_expires_in: z.number().int().positive().optional(),
  refresh_token_expires_at: z.number().int().positive().optional(),
});
type TokenResponse = z.infer<typeof tokenResponse>;

export interface CodeGrant {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly code: string;
  readonly redirectUri: string;
}

const SCOPE_SEPARATOR = /[\s,]+/;

function retryable(status: number): boolean {
  return status === 429 || status >= 500;
}

function transient(status: number): ProviderFailure {
  return new ProviderFailure({ kind: 'transient', detail: `http_${status}` });
}

function refreshExpiry(
  now: Temporal.Instant,
  token: TokenResponse,
): { readonly refreshExpiresAt?: Temporal.Instant } {
  const seconds = token.refresh_token_expires_in;
  if (seconds !== undefined) return { refreshExpiresAt: now.add({ seconds }) };
  const at = token.refresh_token_expires_at;
  return at === undefined
    ? {}
    : { refreshExpiresAt: Temporal.Instant.fromEpochMilliseconds(at * 1000) };
}

export interface ExchangedToken {
  readonly credentials: PinterestCredentials;
  readonly grantedScopes: readonly string[];
  readonly accessExpiresAt: Temporal.Instant;
  readonly refreshExpiresAt?: Temporal.Instant;
}

export async function exchangeCode(ctx: BaseContext, grant: CodeGrant): Promise<ExchangedToken> {
  const authorization = basicAuth(grant.clientId, grant.clientSecret);
  const form = {
    grant_type: 'authorization_code',
    code: grant.code,
    redirect_uri: grant.redirectUri,
    continuous_refresh: 'true',
  };
  const response = await postForm(ctx, TOKEN_URL, form, authorization);
  if (retryable(response.status)) throw transient(response.status);
  if (response.status === 401)
    throw new ProviderFailure({ kind: 'app_config', code: 'client_invalid' });
  if (!isSuccess(response.status))
    throw permanent('code_exchange_failed', `http_${response.status}`);
  const token = await readJson(response, tokenResponse, 'private');
  if (token.refresh_token === undefined) throw permanent('refresh_token_missing');
  return {
    credentials: { accessToken: token.access_token, refreshToken: token.refresh_token },
    grantedScopes: splitScopes(token.scope, SCOPE_SEPARATOR),
    accessExpiresAt: ctx.now().add({ seconds: token.expires_in }),
    ...refreshExpiry(ctx.now(), token),
  };
}

export async function refreshAccess(
  ctx: BaseContext,
  { app, credentials }: RefreshInput<PinterestCredentials>,
): Promise<IssuedCredentials<PinterestCredentials>> {
  const authorization = basicAuth(app.clientId, appSecret(app.clientSecret));
  const form = { grant_type: 'refresh_token', refresh_token: credentials.refreshToken };
  const response = await postForm(ctx, TOKEN_URL, form, authorization);
  const { status } = response;
  if (retryable(status)) throw transient(status);
  if (status === 400) throw new ProviderFailure({ kind: 'auth_revoked' });
  if (status === 401) throw new ProviderFailure({ kind: 'app_config', code: 'client_invalid' });
  if (!isSuccess(status)) throw permanent('refresh_failed', `http_${status}`);
  const token = await readJson(response, tokenResponse, 'private');
  const granted = splitScopes(token.scope, SCOPE_SEPARATOR);
  return {
    credentials: {
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? credentials.refreshToken,
    },
    grantedScopes: granted.length === 0 ? [...SCOPES] : granted,
    accessExpiresAt: ctx.now().add({ seconds: token.expires_in }),
    ...(token.refresh_token === undefined ? {} : refreshExpiry(ctx.now(), token)),
  };
}
