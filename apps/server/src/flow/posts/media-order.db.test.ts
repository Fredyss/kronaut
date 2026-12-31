import { setTimeout } from 'node:timers/promises';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { lockPost } from '../../access/post-access/lock.ts';
import { fillEvergreen } from '../../actors/evergreen/fill.ts';
import { finishPutBack } from '../../actors/media/video/process-finish.ts';
import { advanceSeries } from '../../actors/series/advance.ts';
import { holdOriginals } from '../../records/original-availability/original.ts';
import { stillDamaged } from '../../records/original-availability/stored-files.ts';
import { restartWaits } from '../../records/original-availability/wait.ts';
import { decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { isQueueFree, lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import { image, insertFile } from './draft/testing.ts';
import type { PostDto } from './read/dto.ts';
import {
  accountA,
  CLI,
  call,
  create,
  db,
  doc,
  insertAccount,
  insertMedia,
  internal,
  owner,
  ownerAuth,
  providers,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from './testing.ts';

const logger = pino({ level: 'silent' });
const NOW = Temporal.Instant.from('2027-01-04T06:00:00Z');
let test: TestDatabase;
let now = NOW;
let first: string;
let second: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  now = NOW;
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
  const media = [await insertMedia('ready'), await insertMedia('ready')];
  [first = '', second = ''] = media.sort((a, b) => (idOf(a) < idOf(b) ? -1 : 1));
});

const idOf = (mediaId: string) => decodePublicId('media', mediaId) ?? '';

const row = (mediaId: string) => (trx: TenantDb) =>
  trx.selectFrom('media_assets').select('id').where('id', '=', idOf(mediaId));

const locked = (mediaId: string) => (trx: TenantDb) => row(mediaId)(trx).forUpdate();

function hold(mediaId: string) {
  return (trx: TenantDb) => locked(mediaId)(trx).execute();
}

async function isHeld(mediaId: string): Promise<boolean> {
  const rows = await owner.withActor(SYSTEM, (trx) => locked(mediaId)(trx).skipLocked().execute());
  return rows.length === 0;
}

function item(mediaId: string, text = 'S obrázkom') {
  return { doc: doc(text), media: [{ mediaId }] };
}

const ON_A = () => ({ accountId: accountA, publishType: 'post' });
const SCHEDULE = { mode: 'instant', scheduleLocal: '2027-01-05T10:00', scheduleTz: TZ };

async function untilWaiting(count: number): Promise<void> {
  await vi.waitFor(async () => expect(await lockWaiters(owner)).toBeGreaterThanOrEqual(count), {
    timeout: 10_000,
    interval: 25,
  });
}

// The request comes while another post changes the video's row, and after an edit that waits for that post and for a
// draft. The draft stays open until the request has ended or 5 seconds are over.
async function afterAnEditThatWaits<T>(
  mediaId: string,
  request: () => Promise<T>,
): Promise<T | 'waited'> {
  let edited: Promise<unknown> | undefined;
  const outcome = await owner.withActor(SYSTEM, async (draft) => {
    await row(mediaId)(draft).forKeyShare().execute();
    const [requested] = await owner.withActor(SYSTEM, async (post) => {
      await row(mediaId)(post).forNoKeyUpdate().execute();
      edited = owner.withActor(SYSTEM, hold(mediaId));
      await untilWaiting(1);
      const started = request();
      await untilWaiting(2);
      return [started];
    });
    if (requested === undefined) throw new Error('no request');
    return await Promise.race([requested, setTimeout(5_000, 'waited' as const)]);
  });
  await edited;
  return outcome;
}

async function firstHeldWhileSecondIsTaken(request: () => Promise<Response>): Promise<Response> {
  let held = false;
  const response = await whileHeld(owner, hold(second), request, async () => {
    held = await isHeld(first);
  });
  expect(held).toBe(true);
  return response;
}

describe('the media of a post are taken in the order of their ids', () => {
  it('when a draft is created with the later one first', async () => {
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('POST', 'posts', ownerAuth, {
        items: [item(second)],
        variants: [{ items: [item(first)] }],
        destinations: [{ ...ON_A(), variant: 0 }],
      }),
    );
    expect(response.status).toBe(201);
  });

  it('when a draft gets new ones, together with those it has', async () => {
    const post = await create(ownerAuth, { items: [item(first)], destinations: [ON_A()] });
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('PATCH', `posts/${post.id}`, ownerAuth, {
        expectedVersion: post.version,
        items: [item(second)],
      }),
    );
    expect(response.status).toBe(200);
  });

  it('when only the title of a post changes', async () => {
    const post = await create(ownerAuth, {
      items: [item(second), { role: 'thread', ...item(first) }],
      destinations: [ON_A()],
    });
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('PATCH', `posts/${post.id}`, ownerAuth, {
        expectedVersion: post.version,
        title: 'Nový názov',
      }),
    );
    expect(response.status).toBe(200);
  });

  it('when a CSV import names the later one first', async () => {
    const row = (mediaId: string) => ({
      items: [item(mediaId)],
      destinations: [ON_A()],
      schedule: SCHEDULE,
    });
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('POST', 'post-imports', ownerAuth, { rows: [row(second), row(first)] }),
    );
    expect(response.status).toBe(201);
  });
});

describe('a cover is taken together with the videos', () => {
  let instagram: string;

  const reel = (cover: string | null) => ({
    items: [
      {
        doc: doc('S obálkou'),
        media: [{ mediaId: second, cover: cover === null ? null : { mediaId: cover } }],
      },
    ],
    destinations: [{ accountId: instagram, publishType: 'reel' }],
  });

  beforeAll(async () => {
    instagram = await insertAccount('Instagram', workspaceId, 'instagram');
  });

  beforeEach(async () => {
    first = await image();
    second = await insertFile({ kind: 'video', mime: 'video/mp4' });
  });

  it('when a draft is created', async () => {
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('POST', 'posts', ownerAuth, reel(first)),
    );
    expect(response.status).toBe(201);
  });

  it('when only a later row of a CSV import names it', async () => {
    const rows = [null, first].map((cover) => ({ ...reel(cover), schedule: SCHEDULE }));
    const response = await firstHeldWhileSecondIsTaken(() =>
      call('POST', 'post-imports', ownerAuth, { rows }),
    );
    expect(response.status).toBe(201);
  });
});

describe('an upload that turns out to be a video there already', () => {
  let upload: string;

  beforeEach(async () => {
    upload = await insertMedia('processing');
  });

  async function finish(): Promise<string> {
    const { storage_key } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('media_assets')
        .select('storage_key')
        .where('id', '=', idOf(first))
        .executeTakeFirstOrThrow(),
    );
    const store = { has: async () => true } as unknown as MediaStore;
    return await finishPutBack({ db, store }, { workspaceId, id: idOf(upload) }, storage_key);
  }

  it('is finished while a draft or an import still uses the video', async () => {
    const outcome = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      await holdOriginals(trx, workspaceId, [idOf(first)]);
      return await Promise.race([finish(), setTimeout(5_000, 'waited')]);
    });
    expect(outcome).toBe('duplicate');
  });

  it('waits for a draft that has the upload, without holding the video meanwhile', async () => {
    let held = true;
    const draft = (trx: TenantDb) => holdOriginals(trx, workspaceId, [idOf(upload)]);
    const outcome = await whileHeld(owner, draft, finish, async () => {
      held = await isHeld(first);
    });
    expect(held).toBe(false);
    expect(outcome).toBe('duplicate');
  });

  it('is not queued behind an edit that waits for a draft', async () => {
    const outcome = await afterAnEditThatWaits(first, finish);
    expect(outcome).toBe('duplicate');
  });
});

describe('a look at marked files that are good again', () => {
  it('is not queued behind an edit that waits for a draft', async () => {
    const mediaIds = [idOf(second), idOf(first)];
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('media_assets')
        .set({ damaged_at: sql<Date>`now()` })
        .where('id', 'in', mediaIds)
        .execute(),
    );
    const store = { check: async () => ({ state: 'good' }) } as unknown as MediaStore;
    const outcome = await afterAnEditThatWaits(second, () =>
      db.withTenant(workspaceId, SYSTEM, (trx) =>
        stillDamaged(trx, store, { workspaceId, mediaIds }),
      ),
    );
    expect(outcome).toEqual(new Set());
  });
});

describe('a change to all videos that wait to be cleared', () => {
  it('is not queued behind an edit that waits for a draft', async () => {
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('media_assets')
        .set({ free_since: sql<Date>`now()` })
        .where('id', 'in', [idOf(first), idOf(second)])
        .execute(),
    );
    const outcome = await afterAnEditThatWaits(second, async () => {
      await db.withTenant(workspaceId, SYSTEM, (trx) => restartWaits(trx, workspaceId));
      return 'restarted';
    });
    expect(outcome).toBe('restarted');
  });
});

async function channelWith(label: string, ...times: string[]): Promise<string> {
  const channel = await insertAccount(label);
  const slots = times.map((time) => ({ weekday: 1, time }));
  const response = await call('PUT', `channels/${channel}/queue`, ownerAuth, {
    timezone: TZ,
    slots,
  });
  expect(response.status).toBe(200);
  return channel;
}

async function evergreen(channel: string, mediaId: string): Promise<PostDto> {
  const post = await create(ownerAuth, {
    items: [item(mediaId)],
    destinations: [{ accountId: channel, publishType: 'post' }],
  });
  expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
  return post;
}

function fill(): Promise<string> {
  return fillEvergreen({ db, logger, providers, now: () => now });
}

function copiesOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('evergreen_runs as r')
      .innerJoin('post_destinations as d', 'd.post_id', 'r.copy_post_id')
      .select(['r.copy_post_id as id', 'd.state', 'd.scheduled_local'])
      .where('r.evergreen_post_id', '=', internal(post.id))
      .orderBy('r.slot_at')
      .execute(),
  );
}

function occurrencesOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select('id')
      .where('series_id', '=', decodePublicId('series', post.seriesId ?? '') ?? '')
      .execute(),
  );
}

async function readCopy(id: string | null | undefined): Promise<PostDto> {
  const response = await call('GET', `posts/${encodePublicId('post', id ?? '')}`, ownerAuth);
  return (await response.json()) as PostDto;
}

async function approvedCopy(post: PostDto): Promise<string> {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('sessions')
      .set({ reauthenticated_at: new Date(now.epochMilliseconds) })
      .execute(),
  );
  const [copy] = await copiesOf(post);
  expect(copy).toMatchObject({ state: 'draft' });
  await decided(await openRequestOf(await readCopy(copy?.id)), 'approve', ownerAuth);
  return copy?.id ?? '';
}

describe('the evergreen task', () => {
  it('has finished one copy before it starts the next', async () => {
    const channel = await channelWith('two-copies', '12:00', '17:00');
    const early = await evergreen(channel, first);
    const late = await evergreen(channel, second);
    await whileHeld(owner, hold(second), fill, async () => {
      expect(await copiesOf(early)).toMatchObject([{ state: 'scheduled' }]);
      expect(await copiesOf(late)).toEqual([]);
      expect(await isHeld(first)).toBe(false);
    });
    expect(await copiesOf(late)).toMatchObject([{ scheduled_local: '2027-01-04 17:00:00' }]);
  });

  it('has scheduled one approved copy before it turns to the next', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const channel = await channelWith('two-approved', '12:00', '17:00');
    const early = await evergreen(channel, first);
    const late = await evergreen(channel, second);
    await fill();
    await approvedCopy(early);
    await approvedCopy(late);
    await whileHeld(owner, hold(second), fill, async () => {
      expect(await copiesOf(early)).toMatchObject([{ state: 'scheduled' }]);
      expect(await copiesOf(late)).toMatchObject([{ state: 'draft' }]);
    });
    expect(await copiesOf(late)).toMatchObject([{ state: 'scheduled' }]);
  });

  async function queueFreeWhileOpen(copyId: string, channel: string): Promise<boolean> {
    let free = false;
    const person = (trx: TenantDb) => lockPost(trx, workspaceId, copyId);
    await whileHeld(owner, person, fill, async () => {
      free = await isQueueFree(owner, decodePublicId('socialAccount', channel) ?? '');
    });
    return free;
  }

  it('leaves the queue to a person who has an approved copy open', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const channel = await channelWith('approved-open', '12:00');
    const post = await evergreen(channel, first);
    await fill();
    const copy = await approvedCopy(post);
    expect(await queueFreeWhileOpen(copy, channel)).toBe(true);
    expect(await copiesOf(post)).toMatchObject([{ state: 'scheduled' }]);
  });

  it('leaves the queue to a person who has a copy open that missed its slot', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const channel = await channelWith('missed-open', '12:00');
    const post = await evergreen(channel, first);
    await fill();
    const [copy] = await copiesOf(post);
    now = Temporal.Instant.from('2027-01-04T13:00:00Z');
    expect(await queueFreeWhileOpen(copy?.id ?? '', channel)).toBe(true);
    expect(await openRequestOf(await readCopy(copy?.id))).toMatchObject({ state: 'voided' });
  });

  it('tries a post whose copy fails once in a run, and leaves its slot free', async () => {
    const channel = await channelWith('one-fails', '12:00', '17:00', '19:00');
    const broken = await evergreen(channel, first);
    const good = await evergreen(channel, second);
    const refuse = sql.raw('evergreen_runs_refused_here');
    await owner.withActor(SYSTEM, (trx) =>
      sql`alter table evergreen_runs add constraint ${refuse}
            check (evergreen_post_id <> ${sql.lit(internal(broken.id))}) not valid`.execute(trx),
    );
    try {
      await expect(fill()).rejects.toThrow(/"slots":3,"scheduled":1,.*"failed":1}/);
    } finally {
      await owner.withActor(SYSTEM, (trx) =>
        sql`alter table evergreen_runs drop constraint ${refuse}`.execute(trx),
      );
    }
    expect(await copiesOf(broken)).toEqual([]);
    expect(await copiesOf(good)).toMatchObject([{ scheduled_local: '2027-01-04 17:00:00' }]);
  });
});

describe('the series task', () => {
  it('has finished one series before it starts the next', async () => {
    const repeating = async (mediaId: string) => {
      const post = await create(ownerAuth, { items: [item(mediaId)], destinations: [ON_A()] });
      const response = await scheduleCall(post, {
        ...{ mode: 'instant', scheduleLocal: '2027-01-04T10:00', scheduleTz: TZ },
        repeat: { freq: 'daily' },
      });
      expect(response.status).toBe(200);
      return (await response.json()) as PostDto;
    };
    const both = [await repeating(first), await repeating(second)];
    const [early, late] = both.toSorted((a, b) =>
      (decodePublicId('series', a.seriesId ?? '') ?? '').localeCompare(
        decodePublicId('series', b.seriesId ?? '') ?? '',
      ),
    ) as [PostDto, PostDto];
    now = Temporal.Instant.from('2027-01-04T10:00:00Z');
    const lateMedia = late.items[0]?.media[0]?.mediaId ?? '';
    const advance = () => advanceSeries({ db, logger, providers, now: () => now });
    await whileHeld(owner, hold(lateMedia), advance, async () => {
      expect(await occurrencesOf(early)).toHaveLength(2);
      expect(await occurrencesOf(late)).toHaveLength(1);
    });
    expect(await occurrencesOf(late)).toHaveLength(2);
  });
});
