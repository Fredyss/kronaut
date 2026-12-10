import type { ApiErrorCode } from '@kronaut/contract';
import { HttpError } from './errors.ts';
import { headersFor, respond } from './pipeline/respond.ts';

export type OAuthErrorCode =
  | 'invalid_request'
  | 'invalid_client'
  | 'invalid_grant'
  | 'unsupported_grant_type'
  | 'invalid_target'
  | 'invalid_redirect_uri'
  | 'invalid_client_metadata'
  | 'temporarily_unavailable'
  | 'rate_limited';

export class OAuthError extends Error {
  readonly error: OAuthErrorCode;

  constructor(error: OAuthErrorCode, description: string) {
    super(description);
    this.name = 'OAuthError';
    this.error = error;
  }
}

const FROM_API: Partial<Record<ApiErrorCode, OAuthErrorCode>> = {
  invalid_request: 'invalid_request',
  unsupported_media_type: 'invalid_request',
  payload_too_large: 'invalid_request',
  unavailable: 'temporarily_unavailable',
  rate_limited: 'rate_limited',
};
const BAD_REQUEST: ReadonlySet<OAuthErrorCode> = new Set(['invalid_request']);

// RFC 6749 section 5.2 and RFC 7591 section 3.2.2: OAuth clients read a flat `error` string.
export function oauthFailure(err: unknown, requestId: string, hsts: boolean): Response | null {
  const headers = headersFor(requestId, hsts);
  if (err instanceof OAuthError) {
    return respond(400, { error: err.error, error_description: err.message }, headers);
  }
  if (!(err instanceof HttpError)) return null;
  const error = FROM_API[err.code];
  if (error === undefined) return null;
  if (err.retryAfterSeconds !== undefined) {
    headers.set('Retry-After', String(err.retryAfterSeconds));
  }
  const status = BAD_REQUEST.has(error) ? 400 : err.status;
  return respond(status, { error, error_description: err.message }, headers);
}
