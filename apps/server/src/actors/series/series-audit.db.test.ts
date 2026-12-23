import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  CLI,
  create,
  db,
  draft,
  insertGrant,
  owner,
  ownerAuth,
  ownerId,
  providers,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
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
      .where('post_id', '=', postId)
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
      },
    ]);
  });
});
