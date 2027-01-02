import type { CoverOutcome } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { allowParts, reply } from '../testing/delayed.ts';
import {
  CLI,
  db,
  fake,
  fixture,
  owner,
  SYSTEM,
  setPaused,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from '../testing/harness.ts';
import type { Seeded } from '../testing.ts';
import { endLostCovers } from './rights.ts';
import {
  age,
  coverNetwork,
  coverOf,
  damage,
  destinationState,
  makeCoverDue,
  notesOf,
  setCoverRow,
  stopByPerson,
  videoWithCover,
} from './testing.ts';

let test: TestDatabase;
let covers: ReturnType<typeof coverNetwork>;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-cover-ends');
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
  await run(sql`delete from destination_covers`);
  await run(sql`update instance_state set restored_at = null`);
  expect(left).toEqual([]);
});

const VIDEO = { kind: 'publish', remoteId: 'vid-1', url: 'https://v.example.test/vid-1' } as const;
const SET: CoverOutcome = { kind: 'set' };

const run = (query: ReturnType<typeof sql>) => owner.withActor(CLI, (trx) => query.execute(trx));

async function live(): Promise<Seeded> {
  const { seeded } = await videoWithCover();
  fake.script(VIDEO);
  await covers.publish(seeded);
  expect(await coverOf(seeded)).toMatchObject({ state: 'waiting' });
  return seeded;
}

async function inDoubt(): Promise<Seeded> {
  const seeded = await live();
  covers.network.script.push({ answered: { kind: 'ambiguous', detail: 'timeout' } });
  await covers.minute();
  expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', doubt: true });
  return seeded;
}

const restore = () => run(sql`select instance_mark_restored()`);
const release = () =>
  run(sql`update instance_state set publishing_paused = false, paused_reason = null`);

async function startInstance(): Promise<void> {
  await run(sql`insert into instance_state (instance_id) values (gen_random_uuid())
    on conflict (singleton) do nothing`);
}

const COMES_BACK = {
  channel: {
    off: sql`update social_accounts set status = 'needs_reauth'`,
    on: sql`update social_accounts set status = 'active'`,
  },
  app: {
    off: sql`update provider_apps set status = 'disabled'`,
    on: sql`update provider_apps set status = 'active'`,
  },
};

const endLost = () =>
  db.withTenant(workspaceId, SYSTEM, (trx) =>
    endLostCovers(trx, workspaceId, Temporal.Now.instant()),
  );

describe('a waiting cover', () => {
  it.each(['channel', 'app'] as const)(
    'waits while the %s is switched off, and is set afterwards',
    async (what) => {
      const seeded = await live();
      await run(COMES_BACK[what].off);
      await covers.minute();
      expect(await coverOf(seeded)).toMatchObject({
        state: 'waiting',
        waits_for: what,
        tries: 0,
        minutes: 5,
      });
      await run(COMES_BACK[what].on);
      await makeCoverDue(seeded);
      covers.network.script.push({ answered: SET });
      await covers.minute();
      expect(await coverOf(seeded)).toMatchObject({ state: 'set' });
    },
  );

  it('waits while publishing is paused, also when it is paused during a try', async () => {
    const seeded = await live();
    const pause = () => setPaused(true);
    covers.network.script.push({ answered: SET });
    await pause();
    await covers.minute();
    expect(covers.network.calls).toEqual([]);
    await release();
    covers.network.script[0] = { asked: { kind: 'processing' }, before: pause };
    await covers.minute();
    await release();
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0 });
  });

  it.each([
    ['', sql`state = 'canceled', state_reason = 'user_canceled', version = version + 1`, null],
    [' during the send', null, sql`cancel_requested_at = now()`],
  ])('goes on when the rest is canceled%s, under its own brand', async (_, after, during) => {
    allowParts();
    const chain = coverNetwork();
    const { seeded } = await videoWithCover({ items: [reply('later', 30)] });
    const afterPublic = async () => {
      if (during !== null) await updateDestination(seeded, during);
    };
    fake.script({ ...VIDEO, afterPublic });
    await chain.publish(seeded);
    const strict = (mode: string) =>
      sql`update approval_policies set mode = ${mode} where workspace_id = ${workspaceId} and brand_id is null`;
    await run(sql`with b as (insert into brands (workspace_id, name, slug) values (${workspaceId}, ${`l-${seeded.destinationId}`}, ${`l-${seeded.destinationId}`}) returning id),
        p as (insert into approval_policies (workspace_id, brand_id, mode) select ${workspaceId}, id, 'none' from b)
      update social_accounts set brand_id = (select id from b) where id = ${seeded.accountId}`);
    await run(strict('required'));
    if (after !== null) await updateDestination(seeded, after);
    expect(await destinationState(seeded)).toBe('canceled');
    chain.network.script.push({ answered: SET });
    await chain.minute();
    fake.configureChain({});
    await run(strict('none'));
    expect(await coverOf(seeded)).toMatchObject({ state: 'set' });
  });

  it('is unclear after a restore, and nothing sends it after the release', async () => {
    const seeded = await live();
    await startInstance();
    await restore();
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear', reason: 'restored' });
    await covers.minute();
    expect(await notesOf(seeded)).toEqual([]);
    await release();
    await covers.minute();
    expect(await notesOf(seeded)).toMatchObject([
      { kind: 'cover.unclear', payload: { reason: 'cover_restored', url: VIDEO.url } },
    ]);
    expect(covers.network.calls).toEqual([]);
  });

  it.each([
    ['', {}],
    [', also if the network no longer takes it', { maxBytes: 3 }],
  ])('is unclear when a restore finds the video only afterwards%s', async (_, takes) => {
    const { seeded } = await videoWithCover();
    await startInstance();
    const afterPublic = async () => void (await restore());
    fake.script({ ...VIDEO, afterPublic });
    await coverNetwork({ takes }).publish(seeded);
    await release();
    await run(sql`update instance_state set restored_at = null`);
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear', reason: 'restored' });
  });

  it.each([
    ['clear', live, 'not_set'],
    ['in doubt', inDoubt, 'unclear'],
  ])('ends with the workspace, and a reopened one does not go on (%s)', async (_, start, state) => {
    const seeded = await start();
    const at = (value: ReturnType<typeof sql>) =>
      run(sql`update workspaces set deletion_requested_at = ${value} where id = ${workspaceId}`);
    await at(sql`now()`);
    await makeCoverDue(seeded);
    await covers.minute();
    await at(sql`null`);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state, reason: 'workspace_closed' });
  });

  it('ends from the moment the rules get stricter, also if that is undone', async () => {
    const seeded = await live();
    const policy = (mode: string) =>
      run(sql`update approval_policies set mode = ${mode} where workspace_id = ${workspaceId}`);
    await endLost();
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting' });
    await policy('required');
    await endLost();
    await policy('none');
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
    expect(covers.network.calls).toEqual([]);
  });

  it('ends when whoever scheduled the post may no longer schedule', async () => {
    const seeded = await live();
    const member = (role: string) =>
      run(sql`update memberships set role = ${role} where workspace_id = ${workspaceId}`);
    await member('viewer');
    await covers.minute();
    await member('owner');
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it('is dropped with a deleted post, and nobody is told', async () => {
    const seeded = await live();
    await run(sql`update posts set deleted_at = now() where id = ${seeded.postId}`);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'stopped', reason: 'post_deleted' });
    expect(await notesOf(seeded)).toEqual([]);
  });

  it('is no longer looked at once it ended and its post was deleted', async () => {
    const seeded = await live();
    await setCoverRow(seeded, sql`state = 'not_set', reason = 'time_up', settled_at = now()`);
    await run(sql`update posts set deleted_at = now() where id = ${seeded.postId}`);
    expect(await covers.minute()).toMatchObject({ over: 1 });
    expect(await covers.minute()).toMatchObject({ over: 0 });
    expect(await notesOf(seeded)).toEqual([]);
  });

  it('is not set once its file is damaged or gone', async () => {
    const { seeded, picture } = await videoWithCover();
    fake.script(VIDEO);
    await covers.publish(seeded);
    await damage(picture);
    covers.network.script.push({ answered: SET });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'file_changed' });
    expect(covers.network.sent).toBe(0);
  });
});

describe('an ended cover', () => {
  const asApp = (query: ReturnType<typeof sql>) =>
    db.withTenant(workspaceId, SYSTEM, (trx) => query.execute(trx));

  it("can't be made to wait again by the app", async () => {
    const seeded = await live();
    await stopByPerson(seeded);
    const again = sql`update destination_covers set state = 'waiting', reason = null, settled_at = null
      where destination_id = ${seeded.destinationId}`;
    await expect(asApp(again)).rejects.toMatchObject({ code: 'KR001' });
    expect(await coverOf(seeded)).toMatchObject({ state: 'stopped' });
  });

  it('keeps its reason and its time, and the app can only note that people were told', async () => {
    const seeded = await live();
    await stopByPerson(seeded);
    const set = (assignment: ReturnType<typeof sql>) =>
      asApp(sql`update destination_covers set ${assignment}
                 where destination_id = ${seeded.destinationId}`);
    for (const change of [
      sql`reason = 'post_deleted'`,
      sql`settled_at = now() + interval '1 day'`,
    ]) {
      await expect(set(change)).rejects.toMatchObject({ code: 'KR001' });
    }
    await set(sql`told_at = now()`);
    expect(await coverOf(seeded)).toMatchObject({ reason: 'person', told_at: expect.any(Date) });
  });

  it('is the only one the app can make', async () => {
    const { seeded } = await videoWithCover();
    const make = (state: string, reason: string | null) =>
      asApp(sql`insert into destination_covers (workspace_id, destination_id, sent_at, state, reason, settled_at)
        values (${workspaceId}, ${seeded.destinationId}, now(), ${state}, ${reason},
                case when ${state} = 'waiting' then null else now() end)`);
    await expect(make('waiting', null)).rejects.toMatchObject({ code: '42501' });
    await make('not_set', 'video_unknown');
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set' });
  });
});

describe('a try under way', () => {
  async function stoppedDuring(answer: CoverOutcome | { readonly kind: 'transient' }) {
    const seeded = await live();
    const during = () => stopByPerson(seeded);
    covers.network.script.push({ answered: answer, during });
    await covers.minute();
    return await coverOf(seeded);
  }

  it('finishes when a person stops the cover, and its answer counts', async () => {
    expect(await stoppedDuring(SET)).toMatchObject({ state: 'set', reason: null });
    expect(await stoppedDuring({ kind: 'transient' })).toMatchObject({
      state: 'stopped',
      reason: 'person',
    });
  });

  const GONE = { kind: 'no_video', why: 'gone' } as const;

  it.each([
    ['right_ended', GONE, { state: 'not_set', reason: 'video_gone' }],
    ['right_ended', { kind: 'transient' }, { state: 'unclear', reason: 'right_ended' }],
    ['person', GONE, { state: 'stopped', reason: 'person' }],
    ['post_deleted', GONE, { state: 'stopped', reason: 'post_deleted' }],
  ] as const)('asked to end as %s, ends by the answer %o', async (asked, answered, row) => {
    const seeded = await inDoubt();
    await makeCoverDue(seeded);
    const during = () => setCoverRow(seeded, sql`ends_as = ${asked}`);
    covers.network.script.push({ answered, during });
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject(row);
  });

  it('sends nothing when the cover is stopped before the picture goes out', async () => {
    const seeded = await live();
    await stopByPerson(seeded);
    await covers.minute();
    expect(covers.network.calls).toEqual([]);
    expect(await coverOf(seeded)).toMatchObject({ state: 'stopped' });
    expect(await notesOf(seeded)).toEqual([]);
  });

  it.each([
    ['before the picture goes out, and sends nothing', 'before', { state: 'waiting', tries: 0 }],
    ['after it, and still records the answer', 'during', { state: 'set', tries: 1 }],
  ] as const)('ends when its broker is stopped %s', async (_, when, row) => {
    const stop = new AbortController();
    const stopped = coverNetwork({ stopping: stop.signal });
    const seeded = await live();
    if (when === 'before') stop.abort();
    stopped.network.script.push({ answered: SET, during: () => stop.abort() });
    await stopped.minute();
    expect(stopped.network.sent).toBe(row.tries);
    expect(await coverOf(seeded)).toMatchObject({ ...row, doubt: false, try_id: null });
  });

  it('ends as asked when its broker died', async () => {
    const seeded = await live();
    await setCoverRow(
      seeded,
      sql`try_id = gen_random_uuid(), try_at = now() - interval '6 minutes', doubt = true,
          ends_as = 'right_ended'`,
    );
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear', reason: 'right_ended' });
  });
});

describe('the video', () => {
  it('does not go out with a damaged cover', async () => {
    const { seeded, picture } = await videoWithCover();
    await damage(picture);
    fake.script(VIDEO);
    await covers.publish(seeded);
    expect(await destinationState(seeded)).toBe('failed');
    expect(fake.calls.at(-1)?.events).not.toContain('public');
    expect(await coverOf(seeded)).toBeUndefined();
  });

  it('is never sent again because of its cover', async () => {
    const sent = fake.calls.length;
    const seeded = await inDoubt();
    await age(seeded, 24 * 60);
    await covers.minute();
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear' });
    expect(fake.calls.length).toBe(sent + 1);
    expect(await destinationState(seeded)).toBe('published');
  });

  it('has no row when the post has no cover', async () => {
    const seeded = await fixture.seed();
    fake.script(VIDEO);
    await covers.publish(seeded);
    expect(await destinationState(seeded)).toBe('published');
    expect(await coverOf(seeded)).toBeUndefined();
  });

  it('starts its cover once it was found, without extra time', async () => {
    const { seeded } = await videoWithCover();
    fake.configure({ mode: 'status_by_ref', windowMs: 3_600_000, poll: false });
    fake.script({ kind: 'crash_after_public' });
    await covers.publish(seeded);
    expect(await coverOf(seeded)).toBeUndefined();
    await run(sql`update destination_sends set opened_at = now() - interval '23 hours'
      where destination_id = ${seeded.destinationId}`);
    fake.scriptVerify({ kind: 'found', remoteId: 'vid-9' });
    await updateDestination(seeded, sql`run_at = now()`);
    await covers.verify(seeded);
    expect(await destinationState(seeded)).toBe('published');
    covers.network.script.push({ asked: { kind: 'processing' } });
    await covers.minute();
    expect(covers.network.calls[0]?.remoteId).toBe('vid-9');
    const row = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('destination_covers')
        .select(sql<number>`round(extract(epoch from now() - sent_at) / 3600)::int`.as('hours'))
        .where('destination_id', '=', seeded.destinationId)
        .executeTakeFirstOrThrow(),
    );
    expect(row.hours).toBe(23);
  });
});
