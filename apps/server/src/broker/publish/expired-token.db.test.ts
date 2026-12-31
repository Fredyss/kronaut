import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import {
  createApp,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import { confirmResend, publicSteps, record, run, SETTLED, sendIdOf } from './testing.ts';

const LIVE = { kind: 'publish', remoteId: 'r-1' } as const;
const FRESH = { credentials: { token: 'fresh' }, grantedScopes: [] };
const OVER = "now() - interval '1 hour'";

let test: TestDatabase;
let seeded: Seeded;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-expired');
});

afterAll(async () => {
  fake.configureAuth({ refresh: 'none', warnLeadMs: 0 });
  await stopHarness();
  await test?.stop();
});

beforeEach(async () => {
  fake.configureAuth({ refresh: 'reusable', warnLeadMs: 0 });
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
});

const SOON = "now() + interval '30 seconds'";

async function tokenEnds(at: string): Promise<void> {
  const { numAffectedRows } = await owner.withActor(SYSTEM, (trx) =>
    sql`update account_credentials set access_expires_at = ${sql.raw(at)}
         where social_account_id = ${seeded.accountId}`.execute(trx),
  );
  expect(numAffectedRows).toBe(1n);
}

function destination() {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

const calls = () => ({ sent: publicSteps(), renewed: fake.refreshes.length });

it.each([
  ['over', OVER],
  ['over in a moment', SOON],
])('renews a token that is %s before it sends, and goes on with the new one', async (_, at) => {
  await tokenEnds(at);
  fake.scriptRefresh({ kind: 'issue', issued: FRESH });
  fake.script(LIVE);
  const before = calls();
  await publish(seeded);
  expect(calls()).toEqual({ sent: before.sent + 1, renewed: before.renewed + 1 });
  expect(await destination()).toMatchObject({ state: 'published' });
  expect(fake.calls.at(-1)?.credentials).toEqual({ token: 'fresh' });
});

it('renews on the last try too, which then still sends', async () => {
  await updateDestination(seeded, sql`attempt_count = 5`);
  await tokenEnds(OVER);
  fake.scriptRefresh({ kind: 'issue', issued: FRESH });
  fake.script(LIVE);
  await publish(seeded);
  expect(await destination()).toMatchObject({ state: 'published' });
});

it('renews once, also when the new token looks over too', async () => {
  await tokenEnds(OVER);
  const accessExpiresAt = Temporal.Now.instant().subtract({ minutes: 5 });
  fake.scriptRefresh({ kind: 'issue', issued: { ...FRESH, accessExpiresAt } });
  fake.script(LIVE);
  const { renewed } = calls();
  await publish(seeded);
  expect(calls().renewed).toBe(renewed + 1);
  expect(await destination()).toMatchObject({ state: 'published' });
});

it('does not renew again when the network refuses the new token before it sends', async () => {
  await tokenEnds(OVER);
  fake.scriptRefresh({ kind: 'issue', issued: FRESH });
  fake.script({ kind: 'fail', at: 'before_public', error: { kind: 'auth_expired' } });
  const before = calls();
  await publish(seeded);
  expect(calls()).toEqual({ sent: before.sent, renewed: before.renewed + 1 });
  expect(await destination()).toEqual({ state: 'blocked', state_reason: 'account_needs_reauth' });
});

it('renews once more when the token ends between a refresh and the retry after it', async () => {
  fake.script({ kind: 'fail', at: 'before_public', error: { kind: 'auth_expired' } }, LIVE);
  fake.scriptRefresh({ kind: 'issue', issued: FRESH });
  fake.scriptRefresh({ kind: 'issue', issued: { ...FRESH, credentials: { token: 'newest' } } });
  const before = calls();
  await publish(seeded);
  expect(await destination()).toEqual({ state: 'retry_wait', state_reason: 'auth_refreshed' });
  await tokenEnds(OVER);
  await publish(seeded);
  expect(calls()).toEqual({ sent: before.sent + 1, renewed: before.renewed + 2 });
  expect(await destination()).toMatchObject({ state: 'published' });
  expect(fake.calls.at(-1)?.credentials).toEqual({ token: 'newest' });
});

it('waits for a new token while the old one has seconds left', async () => {
  await tokenEnds(SOON);
  fake.scriptRefresh({ kind: 'fail', error: { kind: 'transient' } });
  const asked = fake.calls.length;
  await publish(seeded);
  expect(fake.calls).toHaveLength(asked);
  expect(await destination()).toEqual({ state: 'retry_wait', state_reason: 'transient_error' });
});

it('sends once when a person confirmed to send again', async () => {
  fake.script({ kind: 'fail', at: 'after_public', error: { kind: 'ambiguous' } }, LIVE);
  await run(seeded);
  await confirmResend(seeded, await sendIdOf(seeded));
  await tokenEnds(OVER);
  fake.scriptRefresh({ kind: 'issue', issued: FRESH });
  const before = calls();
  expect(await run(seeded)).toEqual(SETTLED);
  expect(calls()).toEqual({ sent: before.sent + 1, renewed: before.renewed + 1 });
  expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-1' });
});

it.each<readonly [string, ProviderError, object]>([
  [
    'waits when the network gives no new one yet',
    { kind: 'transient' },
    { state: 'retry_wait', state_reason: 'transient_error' },
  ],
  [
    'asks to connect the channel again when the network refuses',
    { kind: 'auth_revoked' },
    { state: 'blocked' },
  ],
])('%s, and sends nothing', async (_, error, expected) => {
  await tokenEnds(OVER);
  fake.scriptRefresh({ kind: 'fail', error });
  const asked = fake.calls.length;
  const { renewed } = calls();
  await publish(seeded);
  expect(fake.calls).toHaveLength(asked);
  expect(calls().renewed).toBe(renewed + 1);
  expect(await destination()).toMatchObject(expected);
});

it.each([
  ['still good', 'reusable', "now() + interval '1 hour'"],
  ['without a known end', 'reusable', 'null'],
  ['over, on a network that has no renewal', 'none', OVER],
] as const)('sends at once with a token that is %s', async (_, refresh, at) => {
  fake.configureAuth({ refresh, warnLeadMs: 0 });
  await tokenEnds(at);
  const { renewed } = calls();
  fake.script(LIVE);
  await publish(seeded);
  expect(calls().renewed).toBe(renewed);
  expect(await destination()).toMatchObject({ state: 'published' });
});
