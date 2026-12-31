import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { checkAccess } from '../caller/access-check.ts';
import { checkSameHost } from '../caller/same-host.ts';
import { challenged, errorBody, HttpError } from '../errors.ts';
import { readLimited } from '../input.ts';
import { oauthFailure } from '../oauth-error.ts';
import { clientIp } from '../rate-limit/client-ip.ts';
import type { KeyLookup } from '../rate-limit/refused-keys.ts';
import type { Challenge, Via } from '../request.ts';
import type { Turns } from '../turns.ts';
import type { Reentry } from './dispatch.ts';
import { IDEMPOTENCY_RETENTION_MS } from './idempotency.ts';
import type { HttpDeps } from './kernel.ts';
import { headersFor, respond } from './respond.ts';
import type { RouteMatch } from './router.ts';
import { type FoundRequest, serveRoute } from './serve-route.ts';
import type { SlotQueue } from './slot-queue.ts';

export interface Kernel {
  readonly deps: HttpDeps;
  readonly route: (method: string, path: string) => RouteMatch;
  readonly origin: string;
  readonly hsts: boolean;
  readonly maxBody: number;
  readonly reenter: Reentry;
  readonly slots: SlotQueue;
  readonly outsideCalls: Turns;
  readonly keyLookup: KeyLookup;
}

export interface Arrival {
  readonly request: Request;
  readonly requestId: string;
  readonly logger: Logger;
  readonly socket: string | null;
  readonly idempotencyRetentionMs?: number;
  readonly via?: Via;
}

export interface Inbound {
  readonly request: Request;
  readonly url: URL;
  readonly requestId: string;
  readonly logger: Logger;
  readonly now: Temporal.Instant;
  readonly clientIp: string | null;
  readonly idempotencyRetentionMs: number;
  readonly via: Via | null;
  readonly accessEmail: string | null;
}

const NOT_FOUND = 'Not found.';

function serveWeb(kernel: Kernel, request: Request, requestId: string): Response | null {
  const web = kernel.deps.web;
  if (web === undefined) return null;
  const base = new Headers({ 'X-Request-Id': requestId });
  if (kernel.hsts) base.set('Strict-Transport-Security', 'max-age=31536000');
  return web.serve(request, base);
}

function methodNotAllowed(kernel: Kernel, allow: readonly string[], requestId: string): Response {
  const headers = headersFor(requestId, kernel.hsts);
  headers.set('Allow', allow.join(', '));
  const error = new HttpError('invalid_request', 'Method not allowed.', { status: 405 });
  return respond(405, errorBody(error, requestId), headers);
}

export async function pipeline(kernel: Kernel, arrival: Arrival): Promise<Response> {
  const { deps } = kernel;
  const { request, requestId, logger } = arrival;
  const url = new URL(request.url);
  // A tool's in-process route call comes from a request that already passed Access, possibly exempted.
  const accessEmail =
    arrival.via === undefined ? await checkAccess(deps, request, url, logger) : null;
  const matched = kernel.route(request.method, url.pathname);
  if (matched.kind === 'not_found') {
    const page = serveWeb(kernel, request, requestId);
    if (page !== null) return page;
  }
  if (matched.kind === 'found' && matched.bound.sameHost === true) {
    checkSameHost(kernel.origin, request, url);
  }
  const raised =
    matched.kind === 'found' ? deps.routeBodyLimits?.[matched.bound.route.id] : undefined;
  // A raised limit is buffered only for a caller the gate has fully allowed; an owed decision keeps the default
  const raw = raised === undefined ? await readLimited(request, kernel.maxBody) : null;
  if (matched.kind === 'not_found') throw new HttpError('not_found', NOT_FOUND);
  if (matched.kind === 'method_not_allowed') {
    return methodNotAllowed(kernel, matched.allow, requestId);
  }
  // Read after the body, which a client can hold back for minutes. A route with a raised limit reads its body only later.
  const now = deps.clock();
  const ip = clientIp(request, arrival.socket, deps.trustCloudflareIp === true);
  const inbound: Inbound = {
    request,
    url,
    requestId,
    logger,
    now,
    clientIp: ip,
    idempotencyRetentionMs: arrival.idempotencyRetentionMs ?? IDEMPOTENCY_RETENTION_MS,
    via: arrival.via ?? null,
    accessEmail,
  };
  return await served(kernel, { ...inbound, matched, raw, raised });
}

async function served(kernel: Kernel, req: FoundRequest): Promise<Response> {
  const { challenge, errorShape } = req.matched.bound;
  try {
    return await serveRoute(kernel, req);
  } catch (err) {
    const shaped = errorShape === 'oauth' ? oauthFailure(err, req.requestId, kernel.hsts) : null;
    if (shaped !== null) return shaped;
    throw challenge === undefined ? err : challenged(err, challengeFor(challenge, kernel, req.url));
  }
}

function challengeFor(challenge: Challenge, kernel: Kernel, url: URL): string {
  return typeof challenge === 'string' ? challenge : challenge(kernel.origin, url.pathname);
}
