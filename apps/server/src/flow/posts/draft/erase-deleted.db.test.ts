import { randomBytes } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { internalDestination, moveTo, postIn } from '../../../actors/destinations/testing.ts';
import { idleCronDeps } from '../../../actors/media/testing/db.ts';
import { provisionTestWorkspace } from '../../../base/http/testing.ts';
import { cronTaskList } from '../../../cron.ts';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { publishDeps } from '../../../steps/publish/task.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  BASE,
  CLI,
  call,
  create,
  db,
  doc,
  draft,
  internal,
  keyring,
  media,
  owner,
  ownerAuth,
  ownerId,
  providers,
  readyMedia,
  requested,
  startPosts,
  stopPosts,
  workspaceId,
} from '../testing.ts';
import { eraseDeletedPosts } from './erase-deleted.ts';

const silent = pino({ level: 'silent' });

let test: TestDatabase;
let approver: Member;
let closed: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'required', allow_self_approval: false });
  approver = await addMember('erase-approver', true);
  closed = await provisionTestWorkspace(db, ownerId, 'ws-erase-closed');
  await db.withTenant(closed, { kind: 'user', id: ownerId }, (trx) =>
    sql`update workspaces set deletion_requested_at = now() where id = ${closed}`.execute(trx),
  );
});

beforeEach(async () => {
  await owner.withActor(CLI, (trx) => trx.deleteFrom('posts').execute());
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function deletedDaysAgo(post: PostDto, days: number): Promise<void> {
  expect((await call('DELETE', `posts/${post.id}`, ownerAuth)).status).toBe(204);
  const { numUpdatedRows } = await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('posts')
      .set({ deleted_at: sql<Date>`now() - make_interval(days => ${days})` })
      .where('id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
  expect(numUpdatedRows).toBe(1n);
}

async function left(): Promise<string[]> {
  const rows = await owner.withActor(CLI, (trx) => trx.selectFrom('posts').select('id').execute());
  return rows.map((row) => row.id).sort();
}

async function erase(page?: number) {
  return JSON.parse(await eraseDeletedPosts({ db, logger: silent }, page)) as unknown;
}

async function approvedAndPublished(): Promise<PostDto> {
  const post = await requested(
    await create(ownerAuth, {
      items: [{ doc: doc('Ahoj'), media: [{ mediaId: readyMedia }] }],
      destinations: [{ accountId: accountA, publishType: 'post' }],
    }),
  );
  const request = await openRequestOf(post);
  await decided(request, 'approve', approver.auth);
  const response = await call('POST', `posts/${post.id}/schedule`, ownerAuth, {
    expectedVersion: post.version,
    mode: 'asap',
  });
  expect(response.status).toBe(200);
  await moveTo(await internalDestination(post), 'published');
  return post;
}

describe('erasing deleted posts', () => {
  it('erases a post 30 days after it was deleted, and keeps every other one', async () => {
    const gone = await approvedAndPublished();
    const recent = await create(ownerAuth, draft());
    const kept = await approvedAndPublished();
    await deletedDaysAgo(gone, 31);
    await deletedDaysAgo(recent, 29);
    const tasks = cronTaskList(db, silent, {
      ...publishDeps({
        db,
        keyring,
        providers,
        media,
        logger: silent,
        now: () => Temporal.Now.instant(),
        workerId: 'test',
        publicBaseUrl: BASE,
      }),
      ...idleCronDeps(),
    });

    await tasks[CRON_TASKS.postRetention]?.({}, {} as JobHelpers);

    expect(await left()).toEqual([internal(recent.id), internal(kept.id)].sort());
    const { run, audits, revisions } = await owner.withActor(CLI, async (trx) => ({
      run: await trx
        .selectFrom('cron_runs')
        .select(['outcome', 'detail'])
        .where('task', '=', CRON_TASKS.postRetention)
        .executeTakeFirstOrThrow(),
      audits: await trx
        .selectFrom('audit_events')
        .select('action')
        .where('post_id', '=', internal(gone.id))
        .execute(),
      revisions: await trx.selectFrom('post_revisions').select('post_id').distinct().execute(),
    }));
    expect(run.outcome).toBe('ok');
    expect(JSON.parse(run.detail ?? '')).toEqual({ workspaces: 2, posts: 1, failed: 0 });
    expect(audits.map((row) => row.action)).toContain('post.deleted');
    expect(revisions).toEqual([{ post_id: internal(kept.id) }]);
  });

  it('erases drafts and posts whose publishing never settled', async () => {
    for (const post of [
      await create(ownerAuth, draft()),
      (await postInOpen('unconfirmed')).post,
      (await postInOpen('failed')).post,
    ]) {
      await deletedDaysAgo(post, 31);
    }
    expect(await erase()).toEqual({ workspaces: 2, posts: 3, failed: 0 });
    expect(await left()).toEqual([]);
  });

  it('keeps an evergreen copy and remembers the feed item of an erased post', async () => {
    const [source, copy] = [await create(ownerAuth, draft()), await create(ownerAuth, draft())];
    const key = randomBytes(32);
    await owner.withActor(CLI, async (trx) => {
      await sql`insert into evergreen_posts (workspace_id, post_id, owner_user_id)
                values (${workspaceId}, ${internal(source.id)}, ${ownerId})`.execute(trx);
      await sql`insert into evergreen_runs
                  (workspace_id, evergreen_post_id, social_account_id, copy_post_id, slot_at)
                select workspace_id, ${internal(source.id)}, social_account_id, post_id, now()
                  from post_destinations where post_id = ${internal(copy.id)}`.execute(trx);
      await sql`with feed as (
                  insert into rss_feeds (workspace_id, url, name, mode, template, owner_user_id)
                  values (${workspaceId}, 'https://feed.example.test/', 'Feed', 'draft', '{title}', ${ownerId})
                  returning workspace_id, id)
                insert into rss_items (workspace_id, feed_id, key, outcome, post_id)
                select workspace_id, id, ${key}, 'drafted', ${internal(source.id)} from feed`.execute(
        trx,
      );
    });
    await deletedDaysAgo(source, 31);

    expect(await erase()).toEqual({ workspaces: 2, posts: 1, failed: 0 });

    expect(await left()).toEqual([internal(copy.id)]);
    const items = await owner.withActor(CLI, (trx) =>
      trx.selectFrom('rss_items').select(['key', 'outcome', 'post_id']).execute(),
    );
    expect(items).toEqual([{ key, outcome: 'drafted', post_id: null }]);
  });

  it('goes on with the other posts when one cannot be erased, and fails the run', async () => {
    const posts = [];
    for (let n = 0; n < 3; n++) posts.push(await create(ownerAuth, draft()));
    for (const post of posts) await deletedDaysAgo(post, 31);
    const [stuck] = posts.map((post) => internal(post.id)).sort();
    await owner.withActor(CLI, async (trx) => {
      await sql`create function refuse_erase() returns trigger language plpgsql as
                $$ begin raise exception 'refused'; end $$`.execute(trx);
      await sql`create trigger trg_refuse_erase before delete on posts for each row
                when (old.id = ${sql.lit(stuck)}) execute function refuse_erase()`.execute(trx);
    });
    try {
      await expect(erase(1)).rejects.toThrow(
        JSON.stringify({ workspaces: 2, posts: 2, failed: 1 }),
      );
      expect(await left()).toEqual([stuck]);
    } finally {
      await owner.withActor(CLI, (trx) => sql`drop function refuse_erase() cascade`.execute(trx));
    }
  });

  it('erases nothing while publishing is paused, also when the pause starts during a run', async () => {
    const posts = [await create(ownerAuth, draft()), await create(ownerAuth, draft())];
    for (const post of posts) await deletedDaysAgo(post, 31);
    const [, second] = posts.map((post) => internal(post.id)).sort();
    await owner.withActor(CLI, async (trx) => {
      await sql`create function pause_now() returns trigger language plpgsql security definer as
                $$ begin
                  insert into public.instance_state (instance_id, publishing_paused, paused_reason)
                  values (gen_random_uuid(), true, 'restore_quarantine')
                  on conflict (singleton) do update set
                    publishing_paused = true, paused_reason = 'restore_quarantine';
                  return null;
                end $$`.execute(trx);
      await sql`create trigger trg_pause_now after delete on posts for each row
                execute function pause_now()`.execute(trx);
    });
    try {
      expect(await erase()).toEqual({ workspaces: 2, posts: 1, failed: 0 });
      expect(await left()).toEqual([second]);
      expect(await erase()).toEqual({ workspaces: 2, posts: 0, failed: 0 });
      expect(await left()).toEqual([second]);
    } finally {
      await owner.withActor(CLI, async (trx) => {
        await sql`drop function pause_now() cascade`.execute(trx);
        await sql`update instance_state set publishing_paused = false, paused_reason = null`.execute(
          trx,
        );
      });
    }
    expect(await erase()).toEqual({ workspaces: 2, posts: 1, failed: 0 });
  });

  it('visits a closed workspace too', async () => {
    await db.withTenant(closed, { kind: 'user', id: ownerId }, (trx) =>
      trx
        .insertInto('posts')
        .values({
          workspace_id: closed,
          origin: 'ui',
          created_by_user_id: ownerId,
          deleted_at: sql<Date>`now() - interval '31 days'`,
        })
        .execute(),
    );
    expect(await erase()).toEqual({ workspaces: 2, posts: 1, failed: 0 });
    expect(await left()).toEqual([]);
  });
});

async function postInOpen(state: 'unconfirmed' | 'failed') {
  await setPolicy({ mode: 'none', allow_self_approval: true });
  const made = await postIn(state);
  await setPolicy({ mode: 'required', allow_self_approval: false });
  return made;
}
