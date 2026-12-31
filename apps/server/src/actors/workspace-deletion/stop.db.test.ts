import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { OPERATOR_SOURCE } from '../../access/audit/write.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  CLI,
  call,
  create,
  db,
  draft,
  internal,
  jobRunAt,
  owner,
  ownerAuth,
  ownerId,
  scheduled,
  startPosts,
  stopPosts as stopFixture,
  workspaceId,
} from '../../flow/posts/testing.ts';
import {
  close,
  type DeletionCaller,
  type DeletionDeps,
  undo,
} from '../../flow/workspace-deletion/deletion.ts';
import { deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { asReviewer, makeLink, opened, openLink } from '../review-links/reviewer/testing.ts';
import {
  createdFeed,
  entries,
  feedAudit,
  feedRow,
  feedServer,
  queueSlots,
  rssOf,
} from '../rss-feeds/testing.ts';
import { stopPostsTask } from './tasks.ts';

const logger = pino({ level: 'silent' });
const SYSTEM = { kind: 'system' } as const;

const feeds = feedServer();
let test: TestDatabase;
let root: string;
let deps: DeletionDeps;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, undefined, feeds);
  root = await mkdtemp(join(tmpdir(), 'kronaut-stop-'));
  deps = { db, log: deletionLogIn(root, logger) };
});

afterAll(async () => {
  await stopFixture();
  await test?.stop();
  await rm(root, { recursive: true, force: true });
});

async function byOwner(): Promise<DeletionCaller> {
  const { id: sessionId } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('sessions')
      .select('id')
      .where('user_id', '=', ownerId)
      .limit(1)
      .executeTakeFirstOrThrow(),
  );
  const session = { sessionId, userId: ownerId };
  return { principal: { kind: 'user', userId: ownerId }, via: null, requestId: null, session };
}
const closeIt = async () => close(deps, { workspaceId, name: null }, await byOwner());
const undoIt = async () => undo(deps, workspaceId, await byOwner());

afterEach(async () => {
  await undoIt().catch(() => null);
});

async function stopJob(): Promise<void> {
  await stopPostsTask({ db, logger })({ workspaceId }, {} as JobHelpers);
}

async function destination(post: PostDto) {
  return await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'state', 'state_reason', 'cancel_requested_at'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

async function cancellations(post: PostDto) {
  return await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['actor_kind', 'surface', 'error_code'])
      .where('post_id', '=', internal(post.id))
      .where('action', '=', 'destination.canceled')
      .execute(),
  );
}

async function setState(post: PostDto, state: ReturnType<typeof sql>): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update post_destinations set ${state} where post_id = ${internal(post.id)}`.execute(
      trx,
    );
  });
}

const planned = async () => await scheduled(await create(ownerAuth, draft()));

describe('closing a workspace', () => {
  it('queues the job and the mail to each owner once', async () => {
    await owner.withActor(CLI, (trx) =>
      sql`delete from graphile_worker._private_jobs`.execute(trx),
    );
    await closeIt();
    const { rows } = await owner.withActor(CLI, (trx) =>
      sql<{ task: string; payload: unknown }>`
        select t.identifier as task, j.payload from graphile_worker._private_jobs j
          join graphile_worker._private_tasks t on t.id = j.task_id
         where t.identifier in ('workspace_stop_posts', 'workspace_notice') order by 1`.execute(
        trx,
      ),
    );
    expect(rows).toEqual([
      {
        task: 'workspace_notice',
        payload: { workspaceId, userId: ownerId, notice: 'deletion_requested' },
      },
      { task: 'workspace_stop_posts', payload: { workspaceId } },
    ]);
  });

  it('cancels what waits and leaves drafts as they are', async () => {
    const waiting = await planned();
    const retrying = await planned();
    await setState(retrying, sql`state = 'retry_wait'`);
    const idea = await create(ownerAuth, draft());
    await closeIt();
    await stopJob();
    for (const post of [waiting, retrying]) {
      const row = await destination(post);
      expect(row).toMatchObject({ state: 'canceled', state_reason: 'workspace_deleted' });
      expect(await jobRunAt(row.id)).toBeUndefined();
      expect(await cancellations(post)).toEqual([
        { actor_kind: 'system', surface: 'worker', error_code: 'workspace_deleted' },
      ]);
    }
    expect((await destination(idea)).state).toBe('draft');
    expect(await undoIt()).toEqual({ canceledPosts: 2, evergreenPosts: 0 });
    expect((await destination(waiting)).state).toBe('canceled');
  });

  it('asks a post that is being sent to stop, once', async () => {
    const post = await planned();
    await setState(
      post,
      sql`state = 'publishing', lease_until = now() + interval '1 minute', claimed_attempt_id = ${randomUUID()}`,
    );
    await closeIt();
    await stopJob();
    const { cancel_requested_at: asked, state } = await destination(post);
    expect(state).toBe('publishing');
    expect(asked).not.toBeNull();
    await stopJob();
    expect((await destination(post)).cancel_requested_at).toEqual(asked);
    await setState(
      post,
      sql`state = 'failed', state_reason = 'permanent_error', lease_until = null, claimed_attempt_id = null`,
    );
  });

  // It may be live already, and a canceled post could go back to draft and out a second time.
  it('leaves a post alone that a restore holds, also after the undo', async () => {
    const [held, free] = [await planned(), await planned()];
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ restore_held: true })
        .where('post_id', '=', internal(held.id))
        .execute(),
    );
    await closeIt();
    await stopJob();
    expect((await destination(held)).state).toBe('scheduled');
    expect((await destination(free)).state).toBe('canceled');
    expect(await undoIt()).toEqual({ canceledPosts: 1, evergreenPosts: 0 });
    expect((await destination(held)).state).toBe('scheduled');
    expect(await cancellations(held)).toEqual([]);
  });

  it('goes through more posts than one batch holds', async () => {
    const posts: PostDto[] = [];
    for (let i = 0; i < 52; i++) posts.push(await planned());
    await closeIt();
    await stopJob();
    const states = await Promise.all(posts.map(async (post) => (await destination(post)).state));
    expect(new Set(states)).toEqual(new Set(['canceled']));
    expect(await undoIt()).toMatchObject({ canceledPosts: 52 });
  });

  it('pauses the feeds, and they stay paused', async () => {
    await queueSlots(accountA, [[1, '09:00']]);
    feeds.reply({ body: rssOf(entries('stop', 1)) });
    const feed = await createdFeed({ channelIds: [accountA], mode: 'queue' });
    await closeIt();
    await undoIt();
    expect(await feedRow(feed.id)).toMatchObject({ state: 'paused', paused_reason: 'manual' });
    expect((await feedAudit(feed.id)).map(({ action }) => action)).toContain('rss_feed.paused');
  });

  it('shuts review links, also for a reviewer who is already in', async () => {
    const post = await create(ownerAuth, draft());
    const made = await makeLink(ownerAuth, [post.id]);
    const cookie = await opened(made.token);
    await closeIt();
    expect((await asReviewer('GET', { cookie, path: 'session' })).status).toBe(404);
    expect((await openLink(made.token)).status).toBe(401);
    await undoIt();
    expect((await asReviewer('GET', { cookie, path: 'session' })).status).toBe(200);
  });
});

describe('undoing it', () => {
  it('starts every wait of a video again, because nobody could keep one meanwhile', async () => {
    const waiting = (trx: TenantDb) =>
      trx
        .selectFrom('media_assets')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .where('free_since', 'is not', null)
        .execute();
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('media_assets')
        .set({ free_since: sql<Date>`now() - interval '20 days'` })
        .where('workspace_id', '=', workspaceId)
        .execute(),
    );
    await closeIt();
    expect(await owner.withActor(SYSTEM, waiting)).not.toEqual([]);
    await undoIt();
    expect(await owner.withActor(SYSTEM, waiting)).toEqual([]);
  });

  it('cancels what the job had not reached yet, so no old plan comes back', async () => {
    const post = await planned();
    await closeIt();
    expect((await destination(post)).state).toBe('scheduled');
    expect(await undoIt()).toMatchObject({ canceledPosts: 1 });
    expect(await destination(post)).toMatchObject({
      state: 'canceled',
      state_reason: 'workspace_deleted',
    });
  });

  it('leaves the posts alone that a member plans afterwards', async () => {
    await closeIt();
    await undoIt();
    const post = await planned();
    await stopJob();
    expect((await destination(post)).state).toBe('scheduled');
    await closeIt();
    expect(await undoIt()).toMatchObject({ canceledPosts: 1 });
  });

  it('counts the evergreen posts apart', async () => {
    const post = await create(ownerAuth, draft());
    expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
    await scheduled(post);
    await planned();
    await closeIt();
    expect(await undoIt()).toEqual({ canceledPosts: 2, evergreenPosts: 1 });
  });

  it('still counts them after a restore, which starts the 7 days again', async () => {
    const early = await planned();
    await closeIt();
    await undoIt();
    await planned();
    await closeIt();
    await stopJob();
    const paused = (on: boolean) =>
      sql`update instance_state set publishing_paused = ${on}, paused_reason = ${on ? 'operator' : null}`;
    // The restore also signs everyone out, and the tests after this one need their session.
    await owner.withActor(CLI, async (trx) => {
      await sql`insert into instance_state (instance_id) values (gen_random_uuid())
                on conflict do nothing`.execute(trx);
      await sql`create temporary table signed_in on commit drop as select * from sessions`.execute(
        trx,
      );
      await sql`select instance_mark_restored()`.execute(trx);
      await sql`insert into sessions select * from signed_in`.execute(trx);
    });
    try {
      expect(await undoIt()).toEqual({ canceledPosts: 1, evergreenPosts: 0 });
    } finally {
      await owner.withActor(CLI, (trx) => paused(false).execute(trx));
    }
    expect((await destination(early)).state).toBe('canceled');
  });

  it('is open to the operator, who is named as such', async () => {
    await close(deps, { workspaceId, name: null }, OPERATOR_SOURCE);
    await undo(deps, workspaceId, OPERATOR_SOURCE);
    const rows = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'actor_kind', 'surface', 'actor_id'])
        .where('action', 'like', 'workspace.deletion%')
        .orderBy('occurred_at', 'desc')
        .limit(2)
        .execute(),
    );
    const operator = { actor_kind: 'cli', surface: 'cli', actor_id: null };
    expect(rows).toEqual([
      { action: 'workspace.deletion_undone', ...operator },
      { action: 'workspace.deletion_requested', ...operator },
    ]);
  });

  it('is refused while the workspace has no owner', async () => {
    await closeIt();
    const role = (name: string) =>
      owner.withActor(CLI, async (trx) => {
        await sql`set local session_replication_role = replica`.execute(trx);
        await sql`update memberships set role = ${name}
                   where workspace_id = ${workspaceId} and user_id = ${ownerId}`.execute(trx);
      });
    await role('admin');
    try {
      await expect(undo(deps, workspaceId, OPERATOR_SOURCE)).rejects.toThrow('without an owner');
      await expect(undoIt()).rejects.toThrow('not found');
    } finally {
      await role('owner');
    }
  });
});
