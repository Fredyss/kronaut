import type { ResponseEncoding, ZipBody } from '@kronaut/contract';
import { connectionWaitExpired } from '@kronaut/db';
import type { Logger } from 'pino';
import { errorBody, HttpError } from '../errors.ts';

const GENERIC_FAILURE = 'Something went wrong. Try again later.';

export function headersFor(requestId: string, hsts: boolean): Headers {
  const headers = new Headers({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
    'X-Request-Id': requestId,
  });
  if (hsts) headers.set('Strict-Transport-Security', 'max-age=31536000');
  return headers;
}

function zipResponse(status: number, file: ZipBody, headers: Headers): Response {
  headers.set('Content-Type', 'application/zip');
  headers.set('Content-Length', String(file.bytes));
  headers.set('Content-Disposition', `attachment; filename="${file.fileName}"`);
  return new Response(file.stream, { status, headers });
}

export function respond(
  status: number,
  body: unknown,
  headers: Headers,
  encoding: ResponseEncoding = 'json',
): Response {
  if (status === 204 || body === undefined) return new Response(null, { status, headers });
  if (encoding === 'text') {
    headers.set('Content-Type', 'text/plain; charset=utf-8');
    return new Response(String(body), { status, headers });
  }
  if (encoding === 'zip') return zipResponse(status, body as ZipBody, headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(body), { status, headers });
}

export function failure(err: unknown, requestId: string, logger: Logger, hsts: boolean): Response {
  if (err instanceof HttpError && err.code !== 'internal') {
    const headers = headersFor(requestId, hsts);
    if (err.retryAfterSeconds !== undefined) {
      headers.set('Retry-After', String(err.retryAfterSeconds));
    }
    if (err.challenge !== undefined) headers.set('WWW-Authenticate', err.challenge);
    return respond(err.status, errorBody(err, requestId), headers);
  }
  logger.error({ err, requestId }, 'request failed');
  if (connectionWaitExpired(err)) {
    const busy = new HttpError('unavailable', 'The server is busy; try again shortly.');
    return respond(busy.status, errorBody(busy, requestId), headersFor(requestId, hsts));
  }
  const internal = new HttpError('internal', GENERIC_FAILURE);
  return respond(500, errorBody(internal, requestId), headersFor(requestId, hsts));
}
