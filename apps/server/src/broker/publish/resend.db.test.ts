import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FakeBehaviour } from '../../steps/publish/testing/fake.ts';
import {
  CLI,
  createApp,
  deps,
  fake,
  fixture,
  owner,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import {
  confirmResend,
  publicSteps,
  record,
  refused,
  run,
  SETTLED,
  sendIdOf,
  take,
} from './testing.ts';

const LIVE = { kind: 'publish', remoteId: 'r-2' } as const;
const UPLOADED = { upload: 'first-session' };
const failing = (kind: string, more: object = {}) =>
  ({
    kind: 'fail',
    at: 'after_public',
    error: { kind, message: 'said the network' },
    ...more,
  }) as FakeBehaviour;

let test: TestDatabase;
let seeded: Seeded;
let first: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-resend');
});

// Each test starts with a part whose first send has an unknown result.
beforeEach(async () => {
  seeded = await seed({ appId: await createApp(`app-${randomUUID()}`) });
  fake.script(failing('ambiguous', { checkpoint: UPLOADED }));
  await run(seeded);
  first = await sendIdOf(seeded);
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

async function sendsDuring(work: () => Promise<unknown>): Promise<number> {
  const before = publicSteps();
  await work();
  return publicSteps() - before;
}

function prepared() {
  return owner.withActor(SYSTEM, async (trx) => {
    const { rows } = await sql<{ send_id: string; provider_state: unknown }>`
      select send_id, provider_state from destination_resends where destination_id = ${seeded.destinationId}
    `.execute(trx);
    return rows;
  });
}

const resend = (behaviour: FakeBehaviour) => {
  fake.script(behaviour);
  return run(seeded);
};

describe('a re-send that a person confirmed', () => {
  beforeEach(() => confirmResend(seeded, first));

  it('goes out once, and not with the first upload session', async () => {
    expect(
      await sendsDuring(async () => {
        expect(await resend(LIVE)).toEqual(SETTLED);
        expect(await run(seeded)).toEqual(SETTLED);
      }),
    ).toBe(1);
    expect(fake.calls.at(-1)?.state).toEqual({});
    expect(await record(seeded)).toMatchObject({
      state: 'confirmed',
      remote_id: 'r-2',
      resent: true,
    });
    expect(await sendIdOf(seeded)).not.toBe(first);
    expect(await prepared()).toEqual([]);
  });

  it('is used up by its public step, so an unknown result needs a new confirmation', async () => {
    await resend(failing('ambiguous'));
    expect(await sendIdOf(seeded)).not.toBe(first);
    expect(await sendsDuring(async () => expect(await run(seeded)).toEqual(SETTLED))).toBe(0);
    expect(await record(seeded)).toMatchObject({ state: 'open', resent: true, refusal: null });
  });

  it.each([
    ['permanent', {}],
    ['transient', {}],
    ['transient', { unproven: true }],
  ])(
    'stays in doubt when the network answers %s %j, and no later schedule sends it',
    async (kind, more) => {
      const answer = failing(kind, { error: { kind, message: 'said the network', ...more } });
      expect(await resend(answer)).toMatchObject({ kind: 'settled', error: { kind } });
      expect(await record(seeded)).toMatchObject({
        state: 'open',
        resent: true,
        refusal: { kind },
      });
      const second = await sendIdOf(seeded);
      expect(second).not.toBe(first);
      const later = [first, null, randomUUID()];
      expect(
        await sendsDuring(async () => {
          for (const sendId of later) {
            await confirmResend(seeded, sendId);
            expect(await run(seeded)).toEqual(SETTLED);
          }
        }),
      ).toBe(0);
    },
  );

  it('keeps its confirmation and its own working state while the network prepares it', async () => {
    const checkpoint = { upload: 'second-session' };
    const pending = { kind: 'pending', pollAfterMs: 5, checkpoint } as const;
    expect(await resend(pending)).toEqual({ kind: 'pending', pollAfterMs: 5 });
    expect(await record(seeded)).toMatchObject({ state: 'open', provider_state: UPLOADED });
    expect(await sendIdOf(seeded)).toBe(first);
    expect(await resend(pending)).toEqual({ kind: 'pending', pollAfterMs: 5 });
    expect(fake.calls.at(-1)?.state).toEqual(checkpoint);
    expect(await prepared()).toEqual([{ send_id: first, provider_state: checkpoint }]);
    expect(await sendsDuring(() => resend(LIVE))).toBe(1);
    expect(fake.calls.at(-1)?.state).toEqual(checkpoint);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', resent: true });
  });

  it.each([
    ['fails', { ...failing('transient'), at: 'before_public' } as FakeBehaviour],
    [
      'loses its worker',
      {
        ...LIVE,
        beforePublic: () => updateDestination(seeded, sql`lease_until = now()`),
      } as unknown as FakeBehaviour,
    ],
  ])(
    'goes on with the same confirmation when it %s before its public step',
    async (_, behaviour) => {
      expect(await sendsDuring(() => resend(behaviour))).toBe(0);
      expect(await sendIdOf(seeded)).toBe(first);
      expect(await record(seeded)).toMatchObject({ state: 'open', resent: false });
      expect(await sendsDuring(() => resend(LIVE))).toBe(1);
      expect(await record(seeded)).toMatchObject({ state: 'confirmed' });
    },
  );

  it('is not sent when the confirmation is taken back during the run', async () => {
    fake.script({ ...LIVE, beforePublic: async () => void (await confirmResend(seeded, null)) });
    expect(
      await sendsDuring(async () => expect(await run(seeded)).toEqual(refused('fenced'))),
    ).toBe(0);
    expect(await record(seeded)).toMatchObject({ state: 'open', resent: false });
  });

  it('confirms the part when the network names the post before a public step', async () => {
    const error = { kind: 'duplicate', remoteId: 'r-1', message: 'exists' };
    await resend({ kind: 'fail', at: 'before_public', error } as FakeBehaviour);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-1' });
    expect(await prepared()).toEqual([]);
  });

  it('sends nothing after the backup it was in was restored', async () => {
    await owner.withActor(CLI, (trx) =>
      sql`
        insert into instance_state (instance_id) values (gen_random_uuid()) on conflict do nothing
      `.execute(trx),
    );
    await owner.withActor(CLI, (trx) => sql`select instance_mark_restored()`.execute(trx));
    await owner.withActor(CLI, (trx) =>
      sql`update instance_state set publishing_paused = false, paused_reason = null`.execute(trx),
    );
    expect(await sendsDuring(async () => expect(await run(seeded)).toEqual(SETTLED))).toBe(0);
    expect(await record(seeded)).toMatchObject({ state: 'open', resent: false });
  });

  it('gives nothing to a second broker once it started', async () => {
    const attemptId = await take(seeded);
    const other = fixture.publishWith({
      providers: deps.providers,
    });
    fake.script({
      ...LIVE,
      afterPublic: async () => {
        expect(await run(seeded, { attemptId, broker: other.broker })).toEqual(SETTLED);
      },
    });
    expect(await sendsDuring(() => run(seeded, { attemptId }))).toBe(1);
  });
});

describe('a part in doubt', () => {
  it.each([
    ['without a confirmation', () => null],
    ['with the id of another send', () => randomUUID()],
  ])('is not sent %s', async (_, sendId) => {
    await confirmResend(seeded, sendId());
    expect(await sendsDuring(async () => expect(await run(seeded)).toEqual(SETTLED))).toBe(0);
    expect(await sendIdOf(seeded)).toBe(first);
  });
});
