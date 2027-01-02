import type { PostTypeSpec } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  CLI,
  fake,
  owner,
  SYSTEM,
  startHarness,
  stopHarness,
  workspaceId,
} from '../../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../../steps/publish/testing.ts';
import {
  coverNetwork,
  coverOf,
  setCoverRow,
  stopByPerson,
  videoWithCover,
} from '../../../steps/publish/video-cover/testing.ts';
import { coverBorn } from './born.ts';

let test: TestDatabase;
let covers: ReturnType<typeof coverNetwork>;

const run = (query: ReturnType<typeof sql>) => owner.withActor(CLI, (trx) => query.execute(trx));

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-cover-checks');
  covers = coverNetwork();
  await run(sql`insert into instance_state (instance_id) values (gen_random_uuid())
    on conflict (singleton) do nothing`);
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(async () => {
  covers.network.script.length = 0;
  covers.network.calls.length = 0;
  covers.network.sent = 0;
  await run(sql`delete from destination_covers`);
  await run(sql`update instance_state set restored_at = null, publishing_paused = false,
    paused_reason = null`);
  await run(sql`update workspaces set deletion_requested_at = null`);
});

const OTHER = '00000000-0000-4000-8000-00000000000a';
const SET = { kind: 'set' } as const;

async function live(): Promise<Seeded> {
  const { seeded } = await videoWithCover();
  fake.script({ kind: 'publish', remoteId: 'vid-1', url: 'https://v.example.test/vid-1' });
  await covers.publish(seeded);
  expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0 });
  return seeded;
}

// The app's own checks come first in a run of the cron task, so the broker is asked directly.
const ask = ({ destinationId }: Seeded) =>
  covers.deps.broker.call('publish.cover', { workspaceId, destinationId });

const ofSend = (set: ReturnType<typeof sql>) => (seeded: Seeded) =>
  run(sql`update destination_sends set ${set} where destination_id = ${seeded.destinationId}`);

const ofPost = (set: ReturnType<typeof sql>) => (seeded: Seeded) =>
  run(sql`update posts set ${set} where id = ${seeded.postId}`);

const ofCover = (set: ReturnType<typeof sql>) => (seeded: Seeded) => setCoverRow(seeded, set);

type Change = (seeded: Seeded) => Promise<unknown>;

const STATES: readonly (readonly [string, Change])[] = [
  [
    'publishing is paused',
    () => run(sql`update instance_state set publishing_paused = true, paused_reason = 'operator'`),
  ],
  ['the workspace is closed', () => run(sql`update workspaces set deletion_requested_at = now()`)],
  ['the post is deleted', ofPost(sql`deleted_at = now()`)],
  [
    'the video was sent before a restore',
    () => run(sql`update instance_state set restored_at = now()`),
  ],
  ['the video was sent a day ago', ofSend(sql`opened_at = now() - interval '24 hours'`)],
  ['the video was sent once more', ofCover(sql`send_id = ${OTHER}`)],
  ['ten pictures were sent', ofCover(sql`tries = 10`)],
];

describe("the broker's own checks", () => {
  it('let a cover through that none of them stops', async () => {
    const seeded = await live();
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 1 });
  });

  it.each(STATES)('ask the network nothing when %s', async (_, change) => {
    const seeded = await live();
    await change(seeded);
    const before = await coverOf(seeded);
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(covers.network.calls).toEqual([]);
    expect(await coverOf(seeded)).toEqual(before);
  });

  it.each<readonly [string, Change]>([
    ['its time has not come', ofCover(sql`next_at = now() + interval '5 minutes'`)],
    ['another try is under way', ofCover(sql`try_id = ${OTHER}, try_at = now()`)],
    [
      'it was asked to end during a try that died',
      ofCover(sql`try_id = ${OTHER}, try_at = now() - interval '6 minutes', ends_as = 'person'`),
    ],
  ])('ask the network nothing when %s', async (_, change) => {
    const seeded = await live();
    await change(seeded);
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(covers.network.calls).toEqual([]);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0 });
  });

  it.each(STATES)('send no picture when meanwhile %s', async (_, change) => {
    const seeded = await live();
    let before: Awaited<ReturnType<typeof coverOf>>;
    covers.network.script.push({
      answered: SET,
      before: async () => {
        await change(seeded);
        before = await coverOf(seeded);
      },
    });
    await ask(seeded);
    expect(covers.network.calls).toHaveLength(1);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toEqual({ ...before, try_id: null });
  });

  it('send no picture when a person stopped it meanwhile', async () => {
    const seeded = await live();
    covers.network.script.push({ answered: SET, before: () => stopByPerson(seeded) });
    await ask(seeded);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toMatchObject({ state: 'stopped', reason: 'person', tries: 0 });
  });

  it.each([
    ['channel', sql`update social_accounts set status = 'needs_reauth'`],
    ['app', sql`update provider_apps set status = 'disabled'`],
  ])('send no picture when the %s stopped working meanwhile', async (_, off) => {
    const seeded = await live();
    covers.network.script.push({ answered: SET, before: () => run(off) });
    await ask(seeded);
    await run(sql`update social_accounts set status = 'active'`);
    await run(sql`update provider_apps set status = 'active'`);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0, doubt: false });
  });
});

describe('a try that another one took over', () => {
  const taken = ofCover(sql`try_id = ${OTHER}, try_at = now()`);

  it('sends no picture', async () => {
    const seeded = await live();
    covers.network.script.push({ answered: SET, before: () => taken(seeded) });
    await ask(seeded);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 0, try_id: OTHER });
  });

  it("doesn't write its answer over the other one's", async () => {
    const seeded = await live();
    covers.network.script.push({ answered: SET, during: () => taken(seeded) });
    await ask(seeded);
    expect(covers.network.sent).toBe(1);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 1, try_id: OTHER });
  });
});

describe('the record of a live video', () => {
  const postType = {
    media: { video: { cover: { afterwards: true, mimes: ['image/png'], maxBytes: 1000 } } },
  } as unknown as PostTypeSpec;
  const record = ({ destinationId }: Seeded) =>
    owner.withTenant(workspaceId, SYSTEM, (trx) =>
      coverBorn(trx, { workspaceId, destinationId, position: 0 }, postType),
    );

  async function ended(): Promise<Seeded> {
    const seeded = await live();
    covers.network.script.push({ answered: { kind: 'refused', why: 'picture' } });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', tries: 1 });
    return seeded;
  }

  it('changes nothing when the same send is recorded twice', async () => {
    const seeded = await ended();
    const before = await coverOf(seeded);
    await record(seeded);
    expect(await coverOf(seeded)).toEqual(before);
  });

  it('starts the cover again when the video was sent once more', async () => {
    const seeded = await ended();
    await ofSend(sql`send_id = ${OTHER}`)(seeded);
    await record(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', reason: null, tries: 0 });
  });
});
