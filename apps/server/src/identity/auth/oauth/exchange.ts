import { HttpError } from '../../../base/http/errors.ts';
import { OAuthError, type OAuthErrorCode } from '../../../base/http/oauth-error.ts';
import { redeemCode } from './redeem.ts';
import { refreshTokens } from './refresh.ts';
import type { IssuedTokens, OAuthDeps, OAuthError as Refusal } from './tokens.ts';

export interface TokenForm {
  readonly grant_type: string;
  readonly client_id: string;
  readonly code?: string | undefined;
  readonly redirect_uri?: string | undefined;
  readonly code_verifier?: string | undefined;
  readonly refresh_token?: string | undefined;
  readonly resource?: string | undefined;
}

const REFUSALS: Readonly<Record<Refusal, string>> = {
  invalid_grant: 'The code or refresh token is invalid, expired, revoked or was already used.',
  invalid_client: 'The client is unknown.',
  invalid_target: 'The resource does not match the one the person consented to.',
};

function missing(name: string): OAuthError {
  return new OAuthError('invalid_request', `${name} is required.`);
}

function run(deps: OAuthDeps, form: TokenForm) {
  const resource = form.resource ?? null;
  if (form.grant_type === 'authorization_code') {
    const { code, redirect_uri: redirectUri, code_verifier: codeVerifier } = form;
    if (code === undefined) throw missing('code');
    if (redirectUri === undefined) throw missing('redirect_uri');
    if (codeVerifier === undefined) throw missing('code_verifier');
    return redeemCode(deps, {
      code,
      clientId: form.client_id,
      redirectUri,
      codeVerifier,
      resource,
    });
  }
  if (form.grant_type === 'refresh_token') {
    if (form.refresh_token === undefined) throw missing('refresh_token');
    return refreshTokens(deps, {
      refreshToken: form.refresh_token,
      clientId: form.client_id,
      resource,
    });
  }
  throw new OAuthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');
}

export async function exchange(deps: OAuthDeps, form: TokenForm): Promise<IssuedTokens> {
  const result = await run(deps, form);
  if (result.ok) return result.tokens;
  if (result.error === 'paused') {
    throw new HttpError(
      'unavailable',
      'This connection is paused after a restore. An owner or admin has to confirm it in Kronaut.',
    );
  }
  const code: OAuthErrorCode = result.error;
  throw new OAuthError(code, REFUSALS[result.error]);
}
