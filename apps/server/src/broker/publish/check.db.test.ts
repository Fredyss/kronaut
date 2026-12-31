import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeBehaviour, FakeCall, FakeVerify } from '../../steps/publish/testing/fake.ts';
import {
  createApp,
  fake,
  fixture,
  owner,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import { lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import {
  check,
  confirmResend,
  record,
  remake,
  run,
  SETTLED,
  sendIdOf,
  setAccount,
  setApp,
  setContent,
  take,
} from './testing.ts';

const FOUND = { kind: 'found', remoteId: 'r-1' } as const;
const ABSENT = { kind: 'absent' } as const;
const UPLOADED = { upload: 'session' };

let test: TestDatabase;
let seeded: Seeded;
let sendId: string;

const inDoubt = {
  kind: 'fail',
  at: 'after_public',
  checkpoint: UPLOADED,
  error: { kind: 'ambiguous', message: 'no answer' },
} as FakeBehaviour;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-check');
});

// Each test starts with a part whose send has an unknown result, on a network that finds posts by their id.
beforeEach(async () => {
  fake.configure({ mode: 'deterministic_id', windowMs: 60_000, poll: false });
  seeded = await seed({ appId: await createApp(`app-${randomUUID()}`) });
  fake.script(inDoubt);
  await run(seeded);
  sendId = await sendIdOf(seeded);
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

// The answer, and how often the network was asked.
async function ask(behaviour?: FakeVerify) {
  const before = fake.checks.length;
  if (behaviour !== undefined) fake.scriptVerify(behaviour);
  const answer = await check(seeded);
  return { answer, asked: fake.checks.length - before };
}

function empty(assignments: ReturnType<typeof sql>) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update destination_sends set ${assignments} where destination_id = ${seeded.destinationId}`.execute(
      trx,
    ),
  );
}

const stillOpen = () =>
  expect(record(seeded)).resolves.toMatchObject({
    state: 'open',
    send_id: sendId,
    remote_id: null,
  });

describe('a check that finds the post', () => {
  it('confirms the part, from what the record says', async () => {
    expect(await ask(FOUND)).toEqual({ answer: SETTLED, asked: 1 });
    expect(fake.checks.at(-1)).toMatchObject({ state: UPLOADED, items: [{ text: 'Ahoj svet' }] });
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-1' });
    expect(await ask()).toEqual({ answer: SETTLED, asked: 0 });
  });

  // A network finds the post by a key that both build from these (`sendKey` of the providers).
  it('asks about exactly what the run sent, also after an edit', async () => {
    const image = { ...(await fixture.storeImage(new TextEncoder().encode('a'))), altText: 'Pes' };
    seeded = await seed({ media: [image], text: 'Dobre\u0301 ra\u0301no\n👋' });
    fake.script(inDoubt);
    await run(seeded);
    await setContent(seeded);
    await ask(FOUND);
    const [sent, asked] = [fake.calls, fake.checks].map((log) => {
      const { settings, items, chain } = log.at(-1) as FakeCall;
      const shown = items.map(({ position, text, media }) => ({ position, text, media }));
      return { settings, chain, shown };
    });
    expect(sent?.shown[0]?.media).toMatchObject([{ altText: 'Pes' }]);
    expect(asked).toEqual(sent);
  });

  it('confirms nothing when the destination says something else by now', async () => {
    await setContent(seeded);
    expect((await ask(FOUND)).answer).toEqual({ kind: 'other_content' });
    await stillOpen();
  });
});

describe('a check that finds nothing', () => {
  it('frees a part that was sent once', async () => {
    expect((await ask(ABSENT)).answer).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'ready', basis: 'absent' });
    expect(await ask()).toEqual({ answer: SETTLED, asked: 0 });
  });

  it('proves nothing on a network that can’t find a post by its id', async () => {
    fake.configure({ mode: 'list_recent_match', windowMs: 60_000, poll: false });
    expect((await ask(ABSENT)).answer).toEqual({ kind: 'unclear', code: 'absent_unproven' });
    await stillOpen();
  });

  it('leaves a part that was sent again to a person', async () => {
    await confirmResend(seeded, sendId);
    fake.script(inDoubt);
    await run(seeded);
    const second = await sendIdOf(seeded);
    expect((await ask(ABSENT)).answer).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'open', refusal: { kind: 'absent' } });
    expect(await sendIdOf(seeded)).not.toBe(second);
  });
});

describe('a check that can’t tell', () => {
  it.each([
    ['the network isn’t sure', { kind: 'inconclusive' }, { kind: 'unclear' }],
    [
      'the network has a fault',
      { kind: 'throw', error: { kind: 'transient', code: 'http_503' } },
      { kind: 'unclear', code: 'http_503' },
    ],
    ['it would have to post', { kind: 'public_step' }, { kind: 'unclear' }],
  ])('because %s leaves the part open', async (_, behaviour, answer) => {
    expect((await ask(behaviour as FakeVerify)).answer).toMatchObject(answer);
    await stillOpen();
  });

  it.each([
    ['its text', sql`rendered_text = null, rendered_sha256 = null`],
    ['its settings', sql`settings = null`],
    ['its media', sql`media = null`],
  ])('because %s was cleaned up asks nothing', async (_, assignments) => {
    await empty(assignments);
    const answer = { kind: 'unclear', code: 'record_incomplete' };
    expect(await ask()).toEqual({ answer, asked: 0 });
    await stillOpen();
  });

  it('because the channel is switched off asks nothing', async () => {
    await setAccount(seeded.accountId, sql`status = 'disabled'`);
    const answer = { kind: 'unclear', code: 'channel_inactive' };
    expect(await ask()).toEqual({ answer, asked: 0 });
    await stillOpen();
  });

  it('because the app of the channel is switched off asks nothing', async () => {
    await setApp(seeded.accountId, 'disabled');
    expect(await ask()).toEqual({ answer: { kind: 'unclear', code: 'app_inactive' }, asked: 0 });
    await stillOpen();
  });

  it('because the network can’t be asked asks nothing', async () => {
    fake.configure({ mode: 'none', windowMs: 0, poll: false });
    const answer = { kind: 'unclear', code: 'verify_unsupported' };
    expect(await ask()).toEqual({ answer, asked: 0 });
    await stillOpen();
  });

  it('asks nothing for a destination that was made again on another channel', async () => {
    seeded = await remake(seeded);
    expect(await ask()).toEqual({ answer: { kind: 'other_channel' }, asked: 0 });
    await stillOpen();
  });
});

describe('a check beside a send', () => {
  it('waits while the run is alive', async () => {
    await confirmResend(seeded, sendId);
    let during: unknown;
    fake.script({
      kind: 'publish',
      afterPublic: async () => {
        during = await ask();
      },
    });
    await run(seeded);
    expect(during).toEqual({ answer: { kind: 'later' }, asked: 0 });
  });

  it('waits too when the run began just after the check', async () => {
    await confirmResend(seeded, sendId);
    const attemptId = await take(seeded);
    fake.script({ kind: 'publish' });
    let sending: Promise<unknown> | undefined;
    const start = AsyncLocalStorage.snapshot();
    const asked = await whileHeld(
      owner,
      (trx) =>
        sql`select 1 from post_destinations where id = ${seeded.destinationId} for update`.execute(
          trx,
        ),
      () => ask(),
      async () => {
        sending = start(() => run(seeded, { attemptId }));
        await vi.waitFor(async () => expect(await lockWaiters(owner)).toBe(2));
      },
    );
    expect(await sending).toEqual(SETTLED);
    expect(asked).toEqual({ answer: { kind: 'later' }, asked: 0 });
    expect(await record(seeded)).toMatchObject({ state: 'confirmed' });
  });

  it.each([
    ['found', FOUND],
    ['absent', ABSENT],
  ])('drops "%s" when a re-send began and ended meanwhile', async (_, result) => {
    await confirmResend(seeded, sendId);
    let second = '';
    const during = async (): Promise<void> => {
      fake.script(inDoubt);
      await run(seeded);
      second = await sendIdOf(seeded);
    };
    expect((await ask({ ...result, during })).answer).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'open', send_id: second, refusal: null });
  });

  it('drops its result while a re-send is under way', async () => {
    await confirmResend(seeded, sendId);
    let sending: Promise<unknown> | undefined;
    let finish: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const during = async (): Promise<void> => {
      await new Promise<void>((begun) => {
        fake.script({
          kind: 'publish',
          beforePublic: async () => {
            begun();
            await held;
          },
        });
        sending = run(seeded);
      });
    };
    expect((await ask({ ...ABSENT, during })).answer).toEqual({ kind: 'later' });
    finish();
    await sending;
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', resent: true });
  });
});
