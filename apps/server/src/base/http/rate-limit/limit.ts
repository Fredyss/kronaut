import type { GrantPrincipal, Principal } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { hmacToken } from '../../crypto/crypto.ts';
import { HttpError } from '../errors.ts';
import { ipSubject } from './client-ip.ts';
import { type Take, takeToken } from './token-bucket.ts';

export interface RateLimits {
  readonly grantPerMinute: number;
  readonly publicPerMinute: number;
  readonly familyPerMinute?: Readonly<Record<string, number>>;
  readonly refusedKeysPerMinute?: number;
}

// A chat app calls from a few addresses for all its users; register is the one public route that stores a row.
export const DEFAULT_RATE_LIMITS: RateLimits = {
  grantPerMinute: 300,
  publicPerMinute: 30,
  familyPerMinute: { agent_register: 10, agent_token: 600 },
};

// As generous as agent_token: a chat app's cloud sends every user's expired token from the same few addresses.
export const REFUSED_KEYS_PER_MINUTE = 600;

const PROBES: ReadonlySet<string> = new Set(['system.health', 'system.ready']);
const IP_KEY_HEX = 32;
const OTHER_FAMILY = 'public';

// One bucket per family, so a burst on login can't starve a channel connect or a Meta deletion callback.
const ROUTE_FAMILIES: Readonly<Record<string, string>> = {
  'auth.login': 'auth',
  'auth.login_code': 'auth',
  'auth.login_passkey_options': 'auth',
  'auth.login_passkey': 'auth',
  'auth.password_reset': 'auth',
  'auth.setup_link_open': 'auth',
  'auth.sign_up': 'sign_up',
  'auth.sign_up_offer': 'sign_up',
  'channels.connect_callback': 'oauth',
  'channels.connect_server_callback': 'oauth',
  'oauth.public_document': 'oauth',
  'meta.deletion': 'meta',
  'meta.deauthorize': 'meta',
  'meta.deletion_status': 'meta',
  'agent_auth.register': 'agent_register',
  'agent_auth.token': 'agent_token',
  'agent_auth.revoke': 'agent_token',
  'agent_auth.resource_metadata': 'agent_token',
  'agent_auth.server_metadata': 'agent_token',
  'review.open': 'review',
};

// Without a client address the other public routes go unlimited, but register still needs a ceiling (ADR-0088).
const INSTANCE_FAMILIES: ReadonlySet<string> = new Set(['agent_register']);

export interface RateLimitDeps {
  readonly db: Database;
  readonly ipKey: Uint8Array;
  readonly limits: RateLimits;
}

export interface RateLimited {
  readonly routeId: string;
  readonly principal: Principal | null;
  readonly unauthenticated: boolean;
  readonly clientIp: string | null;
}

export function grantBucketKey(grantId: string): string {
  return `endpoint:grant:${grantId}`;
}

function familyOf(routeId: string): string {
  return ROUTE_FAMILIES[routeId] ?? OTHER_FAMILY;
}

function ipBucketKey(ipKey: Uint8Array, family: string, clientIp: string): string {
  const digest = hmacToken(ipKey, ipSubject(clientIp)).toString('hex');
  return `endpoint:ip:${family}:${digest.slice(0, IP_KEY_HEX)}`;
}

function takeForGrant(deps: RateLimitDeps, grant: GrantPrincipal): Promise<Take> {
  const actor = { kind: 'grant', id: grant.grantId } as const;
  return deps.db.withTenant(grant.workspaceId, actor, async (trx) => {
    const row = await trx
      .selectFrom('access_grants')
      .select('rate_limit_per_min')
      .where('workspace_id', '=', grant.workspaceId)
      .where('id', '=', grant.grantId)
      .executeTakeFirst();
    const perMinute = row?.rate_limit_per_min ?? deps.limits.grantPerMinute;
    return await takeToken(trx, { key: grantBucketKey(grant.grantId), perMinute });
  });
}

function takePublic(deps: RateLimitDeps, family: string, key: string): Promise<Take> {
  const sized = deps.limits.familyPerMinute?.[family];
  const bucket = { key, perMinute: sized ?? deps.limits.publicPerMinute };
  return deps.db.withActor({ kind: 'system' }, (trx) => takeToken(trx, bucket));
}

function take(deps: RateLimitDeps, req: RateLimited): Promise<Take> | null {
  if (req.principal?.kind === 'grant') return takeForGrant(deps, req.principal);
  if (!req.unauthenticated || PROBES.has(req.routeId)) return null;
  const family = familyOf(req.routeId);
  if (req.clientIp !== null) {
    return takePublic(deps, family, ipBucketKey(deps.ipKey, family, req.clientIp));
  }
  if (!INSTANCE_FAMILIES.has(family)) return null;
  return takePublic(deps, family, `endpoint:instance:${family}`);
}

export async function limitRate(deps: RateLimitDeps, req: RateLimited): Promise<void> {
  const taken = await take(deps, req);
  if (taken === null || taken.allowed) return;
  throw new HttpError('rate_limited', 'Too many requests. Try again later.', {
    retryAfterSeconds: taken.retryAfterSeconds,
  });
}
