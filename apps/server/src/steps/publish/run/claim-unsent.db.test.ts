import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { FakeBehaviour } from '../testing/fake.ts';
import {
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
} from '../testing/harness.ts';
import { fakeManifest, type Seeded } from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-claim-unsent');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(() => {
  fake.configureChain({});
});

function states(seeded: Seeded) {
  return owner.withActor(SYSTEM, async (trx) => {
    const { state } = await trx
      .selectFrom('post_destinations')
      .select('state')
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow();
    const items = await trx
      .selectFrom('destination_items')
      .select('state')
      .where('destination_id', '=', seeded.destinationId)
      .orderBy('position')
      .execute();
    return { state, items: items.map((item) => item.state) };
  });
}

const REFUSED = {
  kind: 'fail',
  error: {
    kind: 'rate_limited',
    scope: 'account',
    resetAt: Temporal.Now.instant().add({ minutes: 1 }),
  },
  at: 'after_public',
} as const;

async function disconnect(seeded: Seeded): Promise<void> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('social_accounts')
      .set({ status: 'disconnected' })
      .where('id', '=', seeded.accountId)
      .executeTakeFirstOrThrow(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

function claimAgain(seeded: Seeded) {
  return updateDestination(seeded, sql`run_at = now() - interval '1 second'`).then(() =>
    publish(seeded),
  );
}

async function publishedMainThenReply(...reply: readonly FakeBehaviour[]): Promise<Seeded> {
  const media = fakeManifest.postTypes[0]?.media;
  if (media === undefined) throw new Error('the fake provider has no post type');
  fake.configureChain({ thread: { maxItems: 5, media } });
  const seeded = await seed({ items: [{ role: 'thread', text: 'Ďalej' }] });
  fake.script({ kind: 'publish', remoteId: 'r0' }, ...reply);
  await publish(seeded);
  return seeded;
}

describe('an item the network’s rate limit refused, when the next claim stops the destination', () => {
  it('is failed, not in flight, once a main item’s channel is disconnected', async () => {
    const seeded = await seed();
    fake.script(REFUSED);
    await publish(seeded);
    expect(await states(seeded)).toEqual({ state: 'retry_wait', items: ['sending'] });
    await disconnect(seeded);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'blocked', items: ['failed'] });
  });

  it('is failed, not in flight, once a reply’s channel is disconnected', async () => {
    const seeded = await publishedMainThenReply(REFUSED);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'retry_wait', items: ['confirmed', 'sending'] });
    await disconnect(seeded);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'blocked', items: ['confirmed', 'failed'] });
  });

  it('is failed when the only earlier attempt stopped before its public step', async () => {
    const seeded = await seed();
    fake.script({ kind: 'fail', error: { kind: 'transient' }, at: 'before_public' }, REFUSED);
    await publish(seeded);
    await claimAgain(seeded);
    await disconnect(seeded);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'blocked', items: ['failed'] });
  });

  it('is failed, not in flight, once the deadline passed', async () => {
    const seeded = await seed();
    fake.script(REFUSED);
    await publish(seeded);
    await updateDestination(seeded, sql`deadline_at = now() - interval '1 minute'`);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'failed', items: ['failed'] });
  });
});

describe('an item that may be live, when the next claim stops the destination', () => {
  it.each(['transient_error', 'absent_verified', 'provider_processing'])(
    'stays in flight after %s',
    async (reason) => {
      const seeded = await seed();
      fake.script({ kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' });
      await publish(seeded);
      await updateDestination(
        seeded,
        sql`state = 'retry_wait', version = version + 1, state_reason = ${reason}`,
      );
      await disconnect(seeded);
      await claimAgain(seeded);
      expect(await states(seeded)).toEqual({ state: 'blocked', items: ['sending'] });
    },
  );

  it('stays in flight when a rate limit follows a refusal that proves nothing', async () => {
    const seeded = await seed();
    const error = { kind: 'transient', unproven: true } as const;
    fake.script({ kind: 'fail', error, at: 'after_public' }, REFUSED);
    await publish(seeded);
    await claimAgain(seeded);
    await disconnect(seeded);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'blocked', items: ['sending'] });
  });

  it('is failed when every refusal proves that nothing went out', async () => {
    const seeded = await seed();
    fake.script({ kind: 'fail', error: { kind: 'transient' }, at: 'after_public' }, REFUSED);
    await publish(seeded);
    await claimAgain(seeded);
    await disconnect(seeded);
    await claimAgain(seeded);
    expect(await states(seeded)).toEqual({ state: 'blocked', items: ['failed'] });
  });
});
