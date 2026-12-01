import {
  type BaseContext,
  type IssuedCredentials,
  ProviderFailure,
  type ProviderHttpResponse,
  type RefreshInput,
  type RevokeInput,
} from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { bodyText, isSuccess } from '../_kit/call.ts';
import { readJson } from '../_kit/http.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { appSecret, basicAuth, postForm, splitScopes } from '../_kit/oauth-token.ts';
import { creditsDepleted } from './errors.ts';
import { X_SCOPES } from './manifest.ts';

export const AUTHORIZE_URL = 'https://x.com/i/oauth2/authorize';
export const API_BASE = 'https://api.x.com/2';
const TOKEN_URL = `${API_BASE}/oauth2/token`;
const REVOKE_URL = `${API_BASE}/oauth2/revoke`;
export const SCOPES = X_SCOPES;

export const xCredentials = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
export type XCredentials = z.infer<typeof xCredentials>;

const CLIENT_ERRORS: ReadonlySet<string> = new Set(['invalid_client', 'unauthorized_client']);
const oauthError = z.looseObject({ error: z.string().optional() });

const tokenResponse = z.looseObject({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  scope: z.string().optional(),
  refresh_token: z.string().min(1).optional(),
});

export interface CodeGrant {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly code: string;
  readonly redirectUri: string;
  readonly verifier: string;
}

export interface ExchangedToken {
  readonly credentials: XCredentials;
  readonly grantedScopes: readonly string[];
  readonly accessExpiresAt: Temporal.Instant;
}

function clientRejected(text: string): boolean {
  try {
    return CLIENT_ERRORS.has(oauthError.safeParse(JSON.parse(text)).data?.error ?? '');
  } catch {
    return false;
  }
}

async function tokenFailure(
  response: ProviderHttpResponse,
  rejected: () => ProviderFailure,
): Promise<ProviderFailure> {
  const { status } = response;
  const detail = `http_${status}`;
  if (status === 429 || status >= 500) return new ProviderFailure({ kind: 'transient', detail });
  const text = await bodyText(response);
  if (creditsDepleted(status, text))
    return new ProviderFailure({ kind: 'permanent', code: 'credits_depleted', detail });
  if (clientRejected(text))
    return new ProviderFailure({ kind: 'app_config', code: 'client_invalid' });
  return rejected();
}

export async function exchangeCode(ctx: BaseContext, grant: CodeGrant): Promise<ExchangedToken> {
  const form = {
    grant_type: 'authorization_code',
    code: grant.code,
    redirect_uri: grant.redirectUri,
    code_verifier: grant.verifier,
  };
  const response = await postForm(
    ctx,
    TOKEN_URL,
    form,
    basicAuth(grant.clientId, grant.clientSecret),
  );
  if (!isSuccess(response.status))
    throw await tokenFailure(response, () =>
      permanent('code_exchange_failed', `http_${response.status}`),
    );
  const token = await readJson(response, tokenResponse, 'private');
  if (token.refresh_token === undefined) throw permanent('refresh_token_missing');
  return {
    credentials: { accessToken: token.access_token, refreshToken: token.refresh_token },
    grantedScopes: splitScopes(token.scope),
    accessExpiresAt: ctx.now().add({ seconds: token.expires_in }),
  };
}

export async function refreshAccess(
  ctx: BaseContext,
  { app, credentials }: RefreshInput<XCredentials>,
): Promise<IssuedCredentials<XCredentials>> {
  const authorization = basicAuth(app.clientId, appSecret(app.clientSecret));
  const form = { grant_type: 'refresh_token', refresh_token: credentials.refreshToken };
  const response = await postForm(ctx, TOKEN_URL, form, authorization);
  const { status } = response;
  if (!isSuccess(status))
    throw await tokenFailure(response, () =>
      status === 400
        ? new ProviderFailure({ kind: 'auth_revoked' })
        : permanent('refresh_failed', `http_${status}`),
    );
  const token = await readJson(response, tokenResponse, 'private');
  const granted = splitScopes(token.scope);
  return {
    credentials: {
      accessToken: token.access_token,
      refreshToken: token.refresh_token ?? credentials.refreshToken,
    },
    grantedScopes: granted.length === 0 ? [...SCOPES] : granted,
    accessExpiresAt: ctx.now().add({ seconds: token.expires_in }),
  };
}

export async function revokeTokens(
  ctx: BaseContext,
  { app, credentials }: RevokeInput<XCredentials>,
): Promise<void> {
  const authorization = basicAuth(app.clientId, appSecret(app.clientSecret));
  let failure: ProviderFailure | undefined;
  for (const token of [credentials.refreshToken, credentials.accessToken]) {
    const response = await postForm(ctx, REVOKE_URL, { token }, authorization);
    if (isSuccess(response.status)) continue;
    failure ??= await tokenFailure(response, () =>
      permanent('revoke_rejected', `http_${response.status}`),
    );
  }
  if (failure !== undefined) throw failure;
}
