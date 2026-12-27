import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  create,
  db,
  draft,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  providers,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { advanceSeries } from './advance.ts';

const logger = pino({ level: 'silent' });
const START = Temporal.Instant.from('2027-01-04T06:00:00Z');
let test: TestDatabase;
let now = START;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  now = START;
  await setPolicy({ mode: 'none' });
});

afterEach(async () => {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('post_series')
      .set({ state: 'stopped' })
      .where('state', '=', 'active')
      .execute(),
  );
});

async function handToKey(grantId: string): Promise<void> {
  const { numUpdatedRows } = await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('post_series')
      .set({ owner_user_id: null, owner_grant_id: grantId })
      .where('state', '=', 'active')
      .where('occurrences', '=', 1)
      .executeTakeFirst(),
  );
  expect(numUpdatedRows).toBe(1n);
}

async function secondOccurrence(grantId?: string): Promise<string> {
  const response = await scheduleCall(await create(ownerAuth, draft()), {
    ...{ mode: 'instant', scheduleLocal: '2027-01-05T09:00', scheduleTz: TZ },
    repeat: { freq: 'daily' },
  });
  expect(response.status).toBe(200);
  now = Temporal.Instant.from('2027-01-05T08:30:00Z');
  if (grantId !== undefined) await handToKey(grantId);
  await advanceSeries({ db, logger, providers, now: () => now });
  await advanceSeries({ db, logger, providers, now: () => now });
  const { id } = await owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('posts')
      .select('id')
      .where('origin', '=', 'recurrence')
      .orderBy('created_at', 'desc')
      .executeTakeFirstOrThrow(),
  );
  return id;
}

function trail(postId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'actor_id', 'sponsor_user_id', 'surface', 'tool'])
      .select('request_id')
      .where('post_id', '=', postId)
      .orderBy('occurred_at')
      .execute(),
  );
}

describe('the audit log of a series step', () => {
  it('names the member it schedules for, and the worker as the surface', async () => {
    expect(await trail(await secondOccurrence())).toEqual([
      {
        action: 'destination.scheduled',
        actor_kind: 'user',
        actor_id: ownerId,
        sponsor_user_id: null,
        surface: 'worker',
        tool: null,
        request_id: null,
      },
    ]);
  });

  it('names the key it asks an approval for', async () => {
    await insertGrant({ scopes: ['posts:draft', 'posts:submit', 'posts:schedule'] });
    const { id } = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('access_grants')
        .select('id')
        .orderBy('created_at', 'desc')
        .executeTakeFirstOrThrow(),
    );
    expect(await trail(await secondOccurrence(id))).toEqual([
      {
        action: 'post.approval_requested',
        actor_kind: 'grant',
        actor_id: id,
        sponsor_user_id: ownerId,
        surface: 'worker',
        tool: null,
        request_id: null,
      },
    ]);
  });

  it('names the system when a request ends because its time passed', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const schedule = { scheduleLocal: '2027-01-11T11:00', scheduleTz: TZ };
    const created = await create(ownerAuth, draft());
    const post = await requested(created, { schedule, repeat: { freq: 'daily' } });
    const requestId = decodePublicId('approvalRequest', (await openRequestOf(post)).id);
    now = Temporal.Instant.from('2027-01-11T10:00:00Z');
    await advanceSeries({ db, logger, providers, now: () => now });
    const rows = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['actor_kind', 'actor_id', 'surface', 'approval_request_id', 'post_version'])
        .select(['args_summary', 'request_id'])
        .where('post_id', '=', internal(post.id))
        .where('action', '=', 'post.approval_voided')
        .execute(),
    );
    expect(rows).toEqual([
      {
        actor_kind: 'system',
        actor_id: null,
        surface: 'worker',
        approval_request_id: requestId,
        post_version: post.version,
        args_summary: { void_reason: 'schedule_changed' },
        request_id: null,
      },
    ]);
  });
});

async function repeating(repeat: object): Promise<PostDto> {
  const response = await scheduleCall(await create(ownerAuth, draft()), {
    ...{ mode: 'instant', scheduleLocal: '2027-01-05T09:00', scheduleTz: TZ },
    repeat,
  });
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

function seriesTrail(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'actor_id', 'surface', 'post_id', 'args_summary'])
      .select(sql<boolean>`request_id is not null`.as('has_request'))
      .where('resource_kind', '=', 'post_series')
      .where('resource_id', '=', decodePublicId('series', post.seriesId ?? ''))
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
}

function startedBy(actorId: string, post: PostDto, rrule: string) {
  return {
    action: 'series.started',
    actor_kind: 'user',
    actor_id: actorId,
    surface: 'ui',
    post_id: internal(post.id),
    args_summary: { rrule },
    has_request: true,
  };
}

function endedFor(reason: string) {
  return {
    action: 'series.ended',
    actor_kind: 'system',
    actor_id: null,
    surface: 'worker',
    post_id: null,
    args_summary: { reason },
    has_request: false,
  };
}

async function advanceAt(iso: string): Promise<void> {
  now = Temporal.Instant.from(iso);
  await advanceSeries({ db, logger, providers, now: () => now });
}

describe('the audit log of a series that starts', () => {
  it('names who scheduled the post to repeat, the post and the rule', async () => {
    const post = await repeating({ freq: 'daily', count: 3 });
    expect(await seriesTrail(post)).toEqual([startedBy(ownerId, post, 'FREQ=DAILY;COUNT=3')]);
  });

  it('names who asked for an approval with a repeat', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const schedule = { scheduleLocal: '2027-01-11T11:00', scheduleTz: TZ };
    const created = await create(ownerAuth, draft());
    const post = await requested(created, { schedule, repeat: { freq: 'daily' } });
    expect(await seriesTrail(post)).toEqual([startedBy(ownerId, post, 'FREQ=DAILY')]);
  });

  it('writes no row for a post that already repeats', async () => {
    const post = await repeating({ freq: 'daily' });
    const body = { expectedVersion: post.version };
    const unscheduled = await call('POST', `posts/${post.id}/unschedule`, ownerAuth, body);
    expect(unscheduled.status).toBe(200);
    const again = await scheduleCall((await unscheduled.json()) as PostDto, {
      ...{ mode: 'instant', scheduleLocal: '2027-01-06T09:00', scheduleTz: TZ },
      repeat: { freq: 'weekly', byDay: ['we'] },
    });
    expect(again.status).toBe(409);
    const starts = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events')
        .select('args_summary')
        .where('action', '=', 'series.started')
        .where('post_id', '=', internal(post.id))
        .execute(),
    );
    expect(starts).toEqual([{ args_summary: { rrule: 'FREQ=DAILY' } }]);
  });
});

describe('the audit log of a series that ends by itself', () => {
  it.each([
    ['count_reached', { freq: 'daily', count: 1 }],
    ['until_passed', { freq: 'daily', until: '2027-01-05' }],
  ])('names the system and %s, once', async (reason, repeat) => {
    const post = await repeating(repeat);
    await advanceAt('2027-01-05T07:00:00Z');
    expect((await seriesTrail(post)).map((row) => row.action)).toEqual(['series.started']);
    await advanceAt('2027-01-05T08:30:00Z');
    await advanceAt('2027-01-05T08:35:00Z');
    expect((await seriesTrail(post)).slice(1)).toEqual([endedFor(reason)]);
  });

  it('names the system when every occurrence was deleted', async () => {
    const post = await repeating({ freq: 'daily' });
    const { numUpdatedRows } = await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('posts')
        .set({ deleted_at: new Date(now.epochMilliseconds) })
        .where('id', '=', internal(post.id))
        .executeTakeFirst(),
    );
    expect(numUpdatedRows).toBe(1n);
    await advanceAt('2027-01-04T06:05:00Z');
    expect((await seriesTrail(post)).slice(1)).toEqual([endedFor('occurrences_deleted')]);
  });
});
