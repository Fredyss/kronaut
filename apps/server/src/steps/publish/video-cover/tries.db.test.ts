import type { CoverOutcome, ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { fake, owner, SYSTEM, startHarness, stopHarness } from '../testing/harness.ts';
import type { Seeded } from '../testing.ts';
import {
  age,
  type CoverBehaviour,
  coverNetwork,
  coverOf,
  damage,
  destinationState,
  makeCoverDue,
  notesOf,
  setCoverRow,
  videoWithCover,
} from './testing.ts';
import { watchCovers } from './watch.ts';

let test: TestDatabase;
let covers: ReturnType<typeof coverNetwork>;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-cover-tries');
  covers = coverNetwork();
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(async () => {
  const left = covers.network.script.splice(0);
  covers.network.sent = 0;
  covers.network.calls.length = 0;
  await owner.withActor(SYSTEM, (trx) => sql`delete from destination_covers`.execute(trx));
  expect(left).toEqual([]);
});

const VIDEO = { kind: 'publish', remoteId: 'vid-1', url: 'https://v.example.test/vid-1' } as const;
const SET: CoverOutcome = { kind: 'set' };
const UNCLEAR: ProviderError = { kind: 'ambiguous', detail: 'timeout' };

async function live(): Promise<Seeded> {
  const { seeded } = await videoWithCover();
  fake.script(VIDEO);
  await covers.publish(seeded);
  expect(await destinationState(seeded)).toBe('published');
  return seeded;
}

async function tried(...script: CoverBehaviour[]): Promise<Seeded> {
  const seeded = await live();
  for (const behaviour of script) {
    await makeCoverDue(seeded);
    covers.network.script.push(behaviour);
    await covers.minute();
  }
  return seeded;
}

const waiting = (waits_for: string, minutes: number, more = {}) => ({
  state: 'waiting',
  reason: null,
  try_id: null,
  waits_for,
  minutes,
  ...more,
});

describe('the cover of a live video', () => {
  it('is set after the video is live, and the post was published before it', async () => {
    const seeded = await live();
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0, waits_for: null });
    covers.network.script.push({ answered: SET });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 1, doubt: false });
    expect(covers.network.calls[0]).toMatchObject({ remoteId: 'vid-1' });
    await covers.minute();
    expect(covers.network.sent).toBe(1);
    expect(await notesOf(seeded)).toEqual([]);
  });

  it('waits without using up a try while the network processes the video', async () => {
    const seeded = await tried({ asked: { kind: 'processing' } });
    expect(await coverOf(seeded)).toMatchObject(waiting('processing', 1, { tries: 0 }));
    await age(seeded, 40);
    await makeCoverDue(seeded);
    covers.network.script.push({ asked: { kind: 'processing' } });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject(waiting('processing', 10, { tries: 0 }));
    await age(seeded, 600);
    await makeCoverDue(seeded);
    covers.network.script.push({ asked: { kind: 'processing' } });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject(waiting('processing', 30, { tries: 0 }));
  });

  it('counts from when the video went live, also after an upload that took hours', async () => {
    const seeded = await live();
    await owner.withActor(SYSTEM, (trx) =>
      sql`update destination_sends set opened_at = now() - interval '3 hours'
           where destination_id = ${seeded.destinationId}`.execute(trx),
    );
    covers.network.script.push({ asked: { kind: 'processing' } });
    await covers.minute();
    const liveMs = Date.now() - (covers.network.calls[0]?.liveSince.epochMilliseconds ?? 0);
    expect(liveMs).toBeLessThan(60_000);
    expect(await coverOf(seeded)).toMatchObject(waiting('processing', 1));
  });

  it('is left for the next minute once a run has asked for 40 seconds', async () => {
    const seeded = await live();
    const start = Temporal.Now.instant();
    let asked = 0;
    const now = () => start.add({ seconds: asked++ === 0 ? 0 : 40 });
    expect(JSON.parse(await watchCovers({ ...covers.deps, now }))).toMatchObject({ due: 1 });
    expect(covers.network.calls).toEqual([]);
    covers.network.script.push({ answered: SET });
    expect(await covers.minute()).toMatchObject({ tried: 1 });
    expect(await coverOf(seeded)).toMatchObject({ state: 'set' });
  });

  it('is asked for only once its time has come', async () => {
    const seeded = await tried({ asked: { kind: 'processing' } });
    expect(await covers.minute()).toMatchObject({ tried: 0 });
    expect(covers.network.calls).toHaveLength(1);
    expect(await coverOf(seeded)).toMatchObject(waiting('processing', 1));
  });

  it.each<[string, ProviderError, string]>([
    ['is busy', { kind: 'transient', detail: 'http_500' }, 'network'],
    ['refuses the app', { kind: 'app_config', code: 'disabled' }, 'app'],
    ['says something new', { kind: 'permanent', code: 'odd' }, 'network'],
  ])('is tried again when the network %s', async (_, error, waitsFor) => {
    const seeded = await tried({ answered: error });
    const row = await coverOf(seeded);
    expect(row).toMatchObject(waiting(waitsFor, 5, { tries: 1, doubt: false }));
    expect(await destinationState(seeded)).toBe('published');
    // A refused app is flagged, and the next tests use it.
    await setAppActive(seeded);
  });

  it('waits until a used-up quota comes back', async () => {
    const resetAt = Temporal.Now.instant().add({ hours: 3 });
    const seeded = await tried({ answered: { kind: 'rate_limited', scope: 'app', resetAt } });
    expect(await coverOf(seeded)).toMatchObject(waiting('quota', 180, { tries: 1, doubt: false }));
  });

  it.each([
    ['an unclear answer', UNCLEAR],
    ['a crash after the picture went out', new Error('boom')],
  ])('is tried again after %s, and is in doubt until then', async (_, answered) => {
    const seeded = await tried({ answered });
    expect(await coverOf(seeded)).toMatchObject(waiting('unclear', 5, { tries: 1, doubt: true }));
    await makeCoverDue(seeded);
    covers.network.script.push({ answered: { kind: 'transient' } });
    await covers.minute();
    // A clear refusal says nothing about the try before it.
    expect(await coverOf(seeded)).toMatchObject(waiting('network', 10, { tries: 2, doubt: true }));
    await makeCoverDue(seeded);
    covers.network.script.push({ answered: SET });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', doubt: false, tries: 3 });
  });

  it.each<[CoverOutcome, string]>([
    [{ kind: 'refused', why: 'not_allowed' }, 'not_allowed'],
    [{ kind: 'refused', why: 'picture' }, 'picture_refused'],
    [{ kind: 'no_video', why: 'failed' }, 'video_failed'],
    [{ kind: 'no_video', why: 'rejected' }, 'video_rejected'],
    [{ kind: 'no_video', why: 'gone' }, 'video_gone'],
  ])(
    'is not set at once after the last word %o, also if an earlier answer was unclear',
    async (outcome, reason) => {
      const seeded = await tried({ answered: UNCLEAR }, { asked: outcome });
      expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason, tries: 1 });
      const linked = reason.startsWith('video_') ? {} : { url: VIDEO.url };
      expect(await notesOf(seeded)).toMatchObject([
        { kind: 'cover.not_set', payload: { reason: `cover_${reason}`, ...linked } },
      ]);
      if (reason.startsWith('video_')) {
        expect((await notesOf(seeded))[0]?.payload).not.toHaveProperty('url');
      }
      await covers.minute();
      expect(await notesOf(seeded)).toHaveLength(1);
      expect(await destinationState(seeded)).toBe('published');
    },
  );

  it.each([
    [{ kind: 'transient' } as const, 'not_set'],
    [UNCLEAR, 'unclear'],
  ])('ends after ten tries (%o)', async (error, state) => {
    const seeded = await tried({ answered: error });
    await setCoverRow(seeded, sql`tries = 9, next_at = now()`);
    covers.network.script.push({ answered: error });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state, reason: 'tries_used', tries: 10 });
    expect(await notesOf(seeded)).toMatchObject([{ kind: `cover.${state}` }]);
  });

  it.each([
    [{ kind: 'transient' } as const, 'not_set'],
    [UNCLEAR, 'unclear'],
  ])('ends 24 hours after the video was sent (%o)', async (error, state) => {
    const seeded = await tried({ answered: error });
    await age(seeded, 24 * 60 - 1);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting' });
    await age(seeded, 24 * 60);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state, reason: 'time_up' });
    expect(covers.network.sent).toBe(1);
  });

  it('counts the 24 hours in the broker too', async () => {
    const seeded = await live();
    await age(seeded, 24 * 60);
    await setCoverRow(seeded, sql`sent_at = now()`);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0 });
    expect(covers.network.calls).toEqual([]);
  });

  it('is not sent again while a try is under way, and is after a broker that died', async () => {
    const seeded = await live();
    const during = async () => {
      await makeCoverDue(seeded);
      expect(await covers.minute()).toMatchObject({ tried: 0 });
    };
    covers.network.script.push({ answered: UNCLEAR, during });
    await covers.minute();
    expect(covers.network.sent).toBe(1);
    await setCoverRow(
      seeded,
      sql`try_id = gen_random_uuid(), try_at = now() - interval '6 minutes', next_at = now()`,
    );
    covers.network.script.push({ answered: SET });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 2 });
  });

  it('is counted and in doubt before the picture goes out', async () => {
    const seeded = await live();
    let row: Awaited<ReturnType<typeof coverOf>>;
    const during = async () => {
      row = await coverOf(seeded);
    };
    covers.network.script.push({ answered: SET, during });
    await covers.minute();
    expect(row).toMatchObject({ state: 'waiting', tries: 1, doubt: true, waits_for: 'unclear' });
  });
});

// The network's rules can become stricter between the approval and the send.
describe('a cover that the network no longer takes', () => {
  const RULES = [
    ['type', { mimes: ['image/jpeg'] }, 'cover_type_unsupported'],
    ['size', { maxBytes: 3 }, 'cover_too_large'],
  ] as const;

  it.each(RULES)("doesn't keep the video back, and is not set (%s)", async (_, takes) => {
    const stricter = coverNetwork({ takes });
    const { seeded } = await videoWithCover();
    fake.script(VIDEO);
    await stricter.publish(seeded);
    expect(await destinationState(seeded)).toBe('published');
    await stricter.minute();
    expect(stricter.network.calls).toEqual([]);
    expect(await coverOf(seeded)).toMatchObject({
      ...{ state: 'not_set', reason: 'picture_refused' },
      ...{ doubt: false, tries: 0 },
    });
    expect(await notesOf(seeded)).toMatchObject([
      { kind: 'cover.not_set', payload: { reason: 'cover_picture_refused', url: VIDEO.url } },
    ]);
  });

  it('counts neither its file nor its AI label', async () => {
    const stricter = coverNetwork({ takes: { maxBytes: 3 } });
    const { seeded, picture } = await videoWithCover();
    await damage(picture);
    fake.script(VIDEO);
    await stricter.publish(seeded);
    expect(await destinationState(seeded)).toBe('published');
    expect(fake.calls.at(-1)?.items[0]?.media).toMatchObject([{ mime: 'video/mp4' }]);
    expect(fake.calls.at(-1)?.items[0]?.media[0]).not.toHaveProperty('cover');
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'picture_refused' });
  });

  it.each(RULES)('stops the post where both go out together (%s)', async (_, takes, code) => {
    const stricter = coverNetwork({ afterwards: false, takes });
    const { seeded } = await videoWithCover();
    const calls = fake.calls.length;
    await stricter.publish(seeded);
    expect(fake.calls).toHaveLength(calls);
    expect(await lastError(seeded)).toEqual(['failed', 'preflight_invalid', code]);
  });
});

async function lastError({ destinationId }: Seeded) {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'last_error_code', 'last_error_message'])
      .where('id', '=', destinationId)
      .executeTakeFirstOrThrow(),
  );
  return [row.state, row.last_error_code, row.last_error_message];
}

async function setAppActive({ destinationId }: Seeded): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update provider_apps set status = 'active' where id in
          (select a.provider_app_id from social_accounts a join post_destinations d on d.social_account_id = a.id
            where d.id = ${destinationId})`.execute(trx),
  );
}
