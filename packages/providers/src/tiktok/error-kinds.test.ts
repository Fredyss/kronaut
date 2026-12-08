import { describe, expect, it } from 'vitest';
import {
  FAULTS,
  failingAt,
  type KindTable,
  probeOutcome,
  type RevokeOutcome,
  revokeThrough,
} from '../_kit/testing/error-kinds.ts';
import type { ScriptedExchange } from '../_kit/testing.ts';
import { revokeGrant } from './oauth.ts';
import { PUBLISH_ID, REFRESH, run, SENT_AT, status, TOKEN, tiktokError } from './testing.ts';

const REVOKE_URL = 'https://open.tiktokapis.com/v2/oauth/revoke/';
const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const state = { publishId: PUBLISH_ID, sentAt: SENT_AT };

describe.each(['poll', 'verify'] as const)('tiktok %s on an egress failure', (action) => {
  it.each(FAULTS)('reads %s as inconclusive', async (kind) => {
    const script = [status({ status: 'PUBLISH_COMPLETE' })];
    const outcome = probeOutcome(await run(action, failingAt(script, 0, kind), { state }));
    expect(outcome).toBe('inconclusive');
  });
});

const fresh: ScriptedExchange = {
  method: 'POST',
  url: TOKEN_URL,
  json: { access_token: 'act.new', expires_in: 86_400, open_id: 'o-1', refresh_token: 'rft.new' },
};
const revoked: ScriptedExchange = { method: 'POST', url: REVOKE_URL, json: {} };
const REVOKE_CHAIN = [tiktokError(400, 'invalid_request', REVOKE_URL), fresh, revoked];

const revoke = (script: readonly ScriptedExchange[]) =>
  revokeThrough(script, (ctx) =>
    revokeGrant(ctx, {
      app: { clientId: 'clientkey1', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
      account: { providerAccountId: 'open-id-1' },
      credentials: { accessToken: TOKEN, refreshToken: REFRESH },
    }),
  );

const PASSED_THROUGH: KindTable<RevokeOutcome> = {
  transient: 'retried',
  ambiguous: 'retried',
  permanent: 'refused',
  duplicate: 'refused',
  rate_limited: 'retried',
  auth_expired: 'refused',
  auth_revoked: 'refused',
  app_config: 'refused',
  egress_timeout: 'retried',
};

// From the refresh on, the stored refresh token may be spent, so no failure there may be retried.
const AFTER_REFRESH: KindTable<RevokeOutcome> = {
  transient: 'refused',
  ambiguous: 'refused',
  permanent: 'refused',
  duplicate: 'refused',
  rate_limited: 'refused',
  auth_expired: 'refused',
  auth_revoked: 'refused',
  app_config: 'refused',
  egress_timeout: 'refused',
};

const REVOKE_TABLE: readonly (readonly [string, number, KindTable<RevokeOutcome>])[] = [
  ['the stored token', 0, PASSED_THROUGH],
  ['the refresh', 1, { ...AFTER_REFRESH, auth_revoked: 'revoked' }],
  ['the fresh token', 2, AFTER_REFRESH],
];

describe.each(REVOKE_TABLE)('tiktok revoke failing at %s', (_, at, table) => {
  it.each(FAULTS)('maps %s on purpose', async (kind) => {
    expect(await revoke(failingAt(REVOKE_CHAIN, at, kind))).toBe(table[kind]);
  });
});
