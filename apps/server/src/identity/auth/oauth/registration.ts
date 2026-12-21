import { OAuthError } from '../../../base/http/oauth-error.ts';
import type { ClientMetadata } from './clients.ts';
import { validRedirectUri } from './redirect.ts';

const NAME_MAX = 120;
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;

export interface RegistrationRequest {
  readonly redirect_uris: readonly string[];
  readonly client_name?: string | undefined;
  readonly token_endpoint_auth_method?: string | undefined;
  readonly grant_types?: readonly string[] | undefined;
  readonly response_types?: readonly string[] | undefined;
}

function clientName(req: RegistrationRequest, firstUri: string): string {
  const given = (req.client_name ?? '').normalize('NFC').replace(INVISIBLE, '').trim();
  if (given.length > NAME_MAX) {
    throw new OAuthError('invalid_client_metadata', `client_name is longer than ${NAME_MAX}.`);
  }
  const name = given === '' ? new URL(firstUri).host : given;
  if (name.length > NAME_MAX) {
    throw new OAuthError(
      'invalid_client_metadata',
      `Send a client_name: the redirect host is longer than ${NAME_MAX}.`,
    );
  }
  return name;
}

function checkFlows(req: RegistrationRequest): void {
  const method = req.token_endpoint_auth_method;
  if (method !== undefined && method !== 'none') {
    throw new OAuthError('invalid_client_metadata', 'Only public clients are supported.');
  }
  const grants = req.grant_types;
  if (
    grants !== undefined &&
    (!grants.includes('authorization_code') || grants.some((g) => !GRANT_TYPES.includes(g)))
  ) {
    throw new OAuthError('invalid_client_metadata', 'Use authorization_code, with refresh_token.');
  }
  if (req.response_types?.some((type) => type !== 'code') === true) {
    throw new OAuthError('invalid_client_metadata', 'Only the code response type is supported.');
  }
}

// Every client gets both grant types: grant types aren't stored, so the answer names what the server allows.
export const GRANT_TYPES: readonly string[] = ['authorization_code', 'refresh_token'];

// RFC 7591: what the client asked for is checked, never widened; a logo is ignored (ADR-0088).
export function clientMetadata(req: RegistrationRequest): ClientMetadata {
  checkFlows(req);
  const [first] = req.redirect_uris;
  if (first === undefined || !req.redirect_uris.every(validRedirectUri)) {
    throw new OAuthError(
      'invalid_redirect_uri',
      'Redirect URIs must be https, or http on 127.0.0.1, [::1] or localhost.',
    );
  }
  return { name: clientName(req, first), redirectUris: [...new Set(req.redirect_uris)] };
}
