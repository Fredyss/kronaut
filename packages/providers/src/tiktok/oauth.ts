import {
  type BaseContext,
  type IssuedCredentials,
  ProviderFailure,
  type ProviderHttpResponse,
  type RefreshInput,
} from '@kronaut/core';
import * as z from 'zod';
import { isSuccess } from '../_kit/call.ts';
import { unexpectedResponse } from '../_kit/failure.ts';
import { tryJson } from '../_kit/http.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { appSecret, postForm, splitScopes } from '../_kit/oauth-token.ts';
import { TIKTOK_SCOPES } from './manifest.ts';

export const AUTHORIZE_URL = 'https://www.tiktok.com/v2/auth/authorize/';
const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const REVOKE_URL = 'https://open.tiktokapis.com/v2/oauth/revoke/';
export const SCOPES: readonly string[] = TIKTOK_SCOPES;

export const tiktokCredentials = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type TiktokCredentials = z.infer<typeof tiktokCredentials>;

const tokenResponse = z.looseObject({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  open_id: z.string().regex(/^[A-Za-z0-9_.-]{1,128}$/),
  refresh_token: z.string().min(1),
  refresh_expires_in: z.number().int().positive().optional(),
  scope: z.string().optional(),
});
export type TokenResponse = z.infer<typeof tokenResponse>;

const oauthError = z.looseObject({ error: z.string().min(1) });

const CLIENT_ERRORS: ReadonlySet<string> = new Set(['invalid_client', 'unauthorized_client']);
const RETRY_ERRORS: ReadonlySet<string> = new Set(['server_error', 'temporarily_unavailable']);

export interface TokenGrant {
  readonly clientKey: string;
  readonly clientSecret: string;
  readonly form: Readonly<Record<string, string>>;
}

interface TokenError {
  readonly status: number;
  readonly error: string | undefined;
}

function tokenFailure({ status, error }: TokenError, fallback: string): ProviderFailure {
  if (status === 429 || status >= 500 || (error !== undefined && RETRY_ERRORS.has(error)))
    return new ProviderFailure({ kind: 'transient', detail: error ?? `http_${status}` });
  if (error !== undefined && CLIENT_ERRORS.has(error))
    return new ProviderFailure({ kind: 'app_config', code: 'client_invalid', detail: error });
  if (fallback === 'refresh_failed' && error === 'invalid_grant')
    return new ProviderFailure({ kind: 'auth_revoked' });
  return permanent(fallback, error ?? `http_${status}`);
}

async function errorOf(response: ProviderHttpResponse): Promise<TokenError> {
  const error = oauthError.safeParse(await tryJson(response)).data?.error;
  return { status: response.status, error };
}

function post(ctx: BaseContext, url: string, grant: TokenGrant) {
  return postForm(ctx, url, {
    client_key: grant.clientKey,
    client_secret: grant.clientSecret,
    ...grant.form,
  });
}

export async function requestToken(
  ctx: BaseContext,
  grant: TokenGrant,
  fallback: 'code_exchange_failed' | 'refresh_failed',
): Promise<TokenResponse> {
  const response = await post(ctx, TOKEN_URL, grant);
  const body: unknown = await tryJson(response);
  const error = oauthError.safeParse(body).data?.error;
  if (!isSuccess(response.status) || error !== undefined)
    throw tokenFailure({ status: response.status, error }, fallback);
  const token = tokenResponse.safeParse(body);
  if (!token.success) throw unexpectedResponse('private', token.error);
  return token.data;
}

export function issued(
  ctx: BaseContext,
  token: TokenResponse,
): IssuedCredentials<TiktokCredentials> {
  const now = ctx.now();
  return {
    credentials: { accessToken: token.access_token, refreshToken: token.refresh_token },
    grantedScopes: splitScopes(token.scope, ','),
    accessExpiresAt: now.add({ seconds: token.expires_in }),
    ...(token.refresh_expires_in === undefined
      ? {}
      : { refreshExpiresAt: now.add({ seconds: token.refresh_expires_in }) }),
  };
}

export async function refreshAccess(
  ctx: BaseContext,
  { app, credentials }: RefreshInput<TiktokCredentials>,
): Promise<IssuedCredentials<TiktokCredentials>> {
  const grant = {
    clientKey: app.clientId,
    clientSecret: appSecret(app.clientSecret),
    form: { grant_type: 'refresh_token', refresh_token: credentials.refreshToken },
  };
  return issued(ctx, await requestToken(ctx, grant, 'refresh_failed'));
}

async function revokeToken(ctx: BaseContext, grant: TokenGrant): Promise<TokenError | undefined> {
  const response = await post(ctx, REVOKE_URL, grant);
  const failed = await errorOf(response);
  return isSuccess(response.status) && failed.error === undefined ? undefined : failed;
}

const FRESH_REVOKE_ATTEMPTS = 3;

function reasonOf(error: unknown): string {
  if (!(error instanceof ProviderFailure)) return 'unexpected_error';
  return error.error.kind === 'permanent' ? error.error.code : error.error.kind;
}

// Once a refresh may have rotated the stored refresh token away, a retried job would read the spent
// token as "already revoked". So from the refresh on, every failure ends permanent: the job doesn't retry it.
function final(error: unknown): ProviderFailure {
  return permanent('revoke_failed', reasonOf(error));
}

async function revokeOnce(ctx: BaseContext, grant: TokenGrant): Promise<ProviderFailure | null> {
  try {
    const failed = await revokeToken(ctx, grant);
    return failed === undefined ? null : tokenFailure(failed, 'revoke_failed');
  } catch (error) {
    return error instanceof ProviderFailure ? error : final(error);
  }
}

async function revokeFresh(ctx: BaseContext, grant: TokenGrant): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    const failure = await revokeOnce(ctx, grant);
    if (failure === null) return;
    if (failure.error.kind !== 'transient' || attempt >= FRESH_REVOKE_ATTEMPTS)
      throw final(failure);
  }
}

export async function revokeGrant(
  ctx: BaseContext,
  input: RefreshInput<TiktokCredentials>,
): Promise<void> {
  const clientSecret = appSecret(input.app.clientSecret);
  const grant = (token: string) => ({
    clientKey: input.app.clientId,
    clientSecret,
    form: { token },
  });
  const first = await revokeToken(ctx, grant(input.credentials.accessToken));
  if (first === undefined) return;
  const failure = tokenFailure(first, 'revoke_failed');
  if (failure.error.kind !== 'permanent') throw failure;
  // The stored access token has often expired by disconnect, while the 180-day refresh token still works.
  let fresh: IssuedCredentials<TiktokCredentials>;
  try {
    fresh = await refreshAccess(ctx, input);
  } catch (error) {
    if (error instanceof ProviderFailure && error.error.kind === 'auth_revoked') return;
    // A refused client rotates nothing, so the operator sees the broken app config as it is.
    if (error instanceof ProviderFailure && error.error.kind === 'app_config') throw error;
    throw final(error);
  }
  await revokeFresh(ctx, grant(fresh.credentials.accessToken));
}
