import { ApiRequestError } from '@kronaut/sdk';

export interface ErrorDetail {
  readonly path: string;
  readonly code: string;
}

// Also when another error wraps the refusal.
export function isUnauthenticated(error: unknown): boolean {
  if (error instanceof ApiRequestError) return error.status === 401;
  return error instanceof Error && isUnauthenticated(error.cause);
}

export function errorCode(error: unknown): string {
  return error instanceof ApiRequestError ? error.code : 'internal';
}

export function errorStatus(error: unknown): number | null {
  return error instanceof ApiRequestError ? error.status : null;
}

export function retryAfterSeconds(error: unknown): number | null {
  return error instanceof ApiRequestError ? error.retryAfterSeconds : null;
}

// A 2xx that fails here lost its body after the server committed, so it is as unsettled as no answer.
export function isAmbiguous(error: unknown): boolean {
  const status = errorStatus(error);
  if (status === null || status === 0 || status >= 500) return true;
  return status >= 200 && status < 300;
}

export function detailCodes(error: unknown): readonly string[] {
  if (!(error instanceof ApiRequestError)) return [];
  return error.body.error.details?.map((detail) => detail.code) ?? [];
}

export function errorDetails(error: unknown): readonly ErrorDetail[] {
  if (!(error instanceof ApiRequestError)) return [];
  return error.body.error.details ?? [];
}

export function needsReauth(error: unknown): boolean {
  return errorCode(error) === 'forbidden' && detailCodes(error).includes('reauth_required');
}
