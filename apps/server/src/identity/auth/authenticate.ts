import type { AuthMode, Route } from '@kronaut/contract';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../base/http/errors.ts';
import type { HttpDeps } from '../../base/http/pipeline/kernel.ts';
import type { KeyLookup } from '../../base/http/rate-limit/refused-keys.ts';
import type { Via } from '../../base/http/request.ts';
import { bearerToken, findGrantToken, type GrantTokenRecord } from './grant.ts';
import { findReviewSession, REVIEW_COOKIE, type ReviewSessionRecord } from './review-session.ts';
import { findSession, SESSION_COOKIE, type SessionRecord, sessionActive } from './session.ts';

export type Authn =
  | { readonly kind: 'public' }
  | { readonly kind: 'session'; readonly record: SessionRecord }
  | { readonly kind: 'grant'; readonly grant: GrantTokenRecord }
  | { readonly kind: 'reviewer'; readonly record: ReviewSessionRecord };

export type AuthnDeps = Pick<HttpDeps, 'db' | 'keys'>;

export interface AuthnRequest {
  readonly route: Route;
  readonly request: Request;
  readonly cookies: ReadonlyMap<string, string>;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  readonly via: Via | null;
  readonly clientIp: string | null;
  readonly keyLookup: KeyLookup;
}

const MCP_ROUTE = 'mcp.endpoint';

type Attempt = Authn | string | HttpError | null;

// Not a 401: that makes an app throw away a sign-in that works again once a person confirms it (ADR-0111).
function pausedError(): HttpError {
  return new HttpError(
    'forbidden',
    'This key or connection is paused after a restore. An owner or admin has to confirm it in Kronaut.',
    { details: [{ path: 'authorization', code: 'grant_paused' }] },
  );
}

async function trySession(deps: AuthnDeps, req: AuthnRequest): Promise<Attempt> {
  const token = req.cookies.get(SESSION_COOKIE);
  if (token === undefined) return null;
  const record = await findSession(deps.db, deps.keys.session, token);
  if (record !== null && sessionActive(record, req.now)) return { kind: 'session', record };
  return 'The session is invalid or has expired.';
}

async function tryGrant(deps: AuthnDeps, req: AuthnRequest): Promise<Attempt> {
  const header = req.request.headers.get('authorization');
  if (header === null) return null;
  const token = bearerToken(header);
  const onMcp = req.route.id === MCP_ROUTE || req.via?.surface === 'mcp';
  const grant = await req.keyLookup(req, async () =>
    token === null ? null : await findGrantToken(deps.db, deps.keys.grant, token, onMcp),
  );
  if (grant instanceof HttpError) return grant;
  if (grant === 'paused') return pausedError();
  if (grant !== null) return { kind: 'grant', grant };
  return 'The API key is invalid, expired or revoked.';
}

async function tryReviewer(deps: AuthnDeps, req: AuthnRequest): Promise<Attempt> {
  const token = req.cookies.get(REVIEW_COOKIE);
  if (token === undefined) return null;
  const record = await findReviewSession(deps.db, deps.keys.review, token);
  if (record !== null) return { kind: 'reviewer', record };
  return 'The review link is invalid, expired or revoked.';
}

function tryMode(deps: AuthnDeps, mode: AuthMode, req: AuthnRequest): Promise<Attempt> {
  if (mode === 'session') return trySession(deps, req);
  if (mode === 'grant') return tryGrant(deps, req);
  return tryReviewer(deps, req);
}

export async function authenticate(deps: AuthnDeps, req: AuthnRequest): Promise<Authn[]> {
  const found: Authn[] = [];
  let rejection: string | HttpError | null = null;
  for (const mode of req.route.auth) {
    if (mode === 'public') {
      found.push({ kind: 'public' });
      break;
    }
    const attempt = await tryMode(deps, mode, req);
    if (attempt === null) continue;
    if (typeof attempt === 'string' || attempt instanceof HttpError) rejection = attempt;
    else found.push(attempt);
  }
  if (found.length > 0) return found;
  if (rejection instanceof HttpError) throw rejection;
  throw new HttpError('unauthenticated', rejection ?? 'Authentication is required.');
}
