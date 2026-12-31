import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  accountB,
  CLI,
  call,
  createUser,
  errorOf,
  fake,
  insertAccount,
  insertGrant,
  login,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  startPosts,
  stopPosts,
  viewerAuth,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { auditsOf, type InState, postIn } from '../destinations/testing.ts';
import type { AudiencePage, AudienceSummary } from './dto.ts';

let test: TestDatabase;
let post: InState;
let onlyB: Auth;

async function member(label: string, role: string, account?: string): Promise<Auth> {
  const id = await createUser(label);
  await owner.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values({
        workspace_id: workspaceId,
        user_id: id,
        role,
        resource_scope: account === undefined ? 'workspace' : 'restricted',
      })
      .execute();
    if (account === undefined) return;
    await trx
      .insertInto('access_scopes')
      .values({
        workspace_id: workspaceId,
        user_id: id,
        social_account_id: decodePublicId('socialAccount', account) ?? '',
      })
      .execute();
  });
  return await login(label);
}

const change = (statement: ReturnType<typeof sql>) =>
  owner.withActor(SYSTEM, (trx) => statement.execute(trx));

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  fake.offerAudience({ capability: 'comments' });
  onlyB = await member('only-b', 'editor', accountB);
});

beforeEach(async () => {
  await change(sql`update posts set deleted_at = now() where deleted_at is null`);
  await change(sql`update social_accounts set capabilities = '{"comments":true}'`);
  await change(sql`delete from rate_buckets`);
  await change(sql`delete from graphile_worker._private_jobs`);
  post = await postIn('published', { text: 'Nové tričká' });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

interface Comment {
  readonly text?: string;
  readonly minute?: number;
  readonly own?: boolean;
  readonly under?: string;
  readonly on?: InState;
  readonly changedMinute?: number;
}

const at = (minute: number) =>
  sql<Date>`timestamptz '2026-12-01 10:00Z' + make_interval(mins => ${minute})`;

let serial = 0;

async function comment({
  text = 'Koľko stoja?',
  minute = 0,
  own = false,
  under,
  on = post,
  changedMinute,
}: Comment = {}): Promise<string> {
  const id = await owner.withActor(SYSTEM, async (trx) => {
    const target = await trx
      .selectFrom('post_destinations')
      .select('social_account_id')
      .where('id', '=', on.destinationId)
      .executeTakeFirstOrThrow();
    const row = await trx
      .insertInto('audience_comments')
      .values({
        workspace_id: workspaceId,
        destination_id: on.destinationId,
        social_account_id: target.social_account_id,
        remote_key: Buffer.alloc(32, ++serial),
        remote_id: `r-${serial}`,
        parent_id: under === undefined ? null : internalId(under),
        own,
        author_name: own ? 'studio' : 'jana',
        author_remote_id: 'u-1',
        body: text,
        written_at: at(minute),
        first_seen_at: at(minute),
        seen_at: sql<Date>`now()`,
        changed_at: changedMinute === undefined ? null : at(changedMinute),
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row.id;
  });
  return encodePublicId('audienceComment', id);
}

const internalId = (id: string) => decodePublicId('audienceComment', id) ?? '';

async function list(query = '', auth: Auth = ownerAuth): Promise<AudiencePage> {
  const response = await call('GET', `audience-comments${query}`, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as AudiencePage;
}

const textsOf = ({ items }: AudiencePage) => items.map(({ text }) => text);

async function summary(auth: Auth = ownerAuth): Promise<AudienceSummary> {
  const response = await call('GET', 'audience-comments/summary', auth);
  expect(response.status).toBe(200);
  return (await response.json()) as AudienceSummary;
}

const done = (id: string, body: object, auth: Auth = ownerAuth) =>
  call('PUT', `audience-comments/${id}/done`, auth, body);

const remove = (id: string, auth: Auth = ownerAuth) =>
  call('DELETE', `audience-comments/${id}`, auth);

const check = (body: object = {}, auth: Auth = ownerAuth) =>
  call('POST', 'audience-comments/check', auth, body);

describe('audience.list', () => {
  it('shows a comment with its post and what the channel answered', async () => {
    const id = await comment();
    await comment({ text: 'Dvadsať eur.', minute: 5, own: true, under: id });
    const { items, posts, nextCursor } = await list();
    expect(items).toEqual([
      {
        id,
        version: 1,
        state: 'answered',
        changed: false,
        destinationId: post.publicId,
        authorName: 'jana',
        text: 'Koľko stoja?',
        writtenAt: '2026-12-01T10:00:00.000Z',
        under: null,
        warnings: null,
        answers: [
          {
            id: expect.any(String),
            text: 'Dvadsať eur.',
            writtenAt: '2026-12-01T10:05:00.000Z',
            warnings: null,
          },
        ],
      },
    ]);
    expect(posts).toEqual([
      expect.objectContaining({
        destinationId: post.publicId,
        accountId: accountA,
        accountLabel: 'Account A',
        lastReadAt: null,
        reading: 'on',
        more: false,
        post: { id: post.post.id, excerpt: 'Nové tričká', thumbnail: null },
      }),
    ]);
    expect(nextCursor).toBeNull();
  });

  it('never gives out the ids a network uses', async () => {
    await comment();
    expect(JSON.stringify(await list())).not.toMatch(/r-\d|u-1/);
  });

  it('puts new comments first, then the newest', async () => {
    const answered = await comment({ text: 'answered', minute: 9 });
    await comment({ own: true, minute: 10, under: answered });
    const marked = await comment({ text: 'done', minute: 8 });
    await done(marked, { version: 1, done: true });
    await comment({ text: 'new, older', minute: 1 });
    await comment({ text: 'new, newer', minute: 2 });
    expect(textsOf(await list())).toEqual(['new, newer', 'new, older', 'answered', 'done']);
    expect(textsOf(await list('?state=new'))).toEqual(['new, newer', 'new, older']);
    expect(textsOf(await list('?state=answered'))).toEqual(['answered']);
    expect(textsOf(await list('?state=done'))).toEqual(['done']);
  });

  it('pages over new and other comments without a gap or a double', async () => {
    for (let n = 0; n < 5; n++) {
      const id = await comment({ text: `c${n}`, minute: Math.floor(n / 2) });
      if (n % 2 === 0) await done(id, { version: 1, done: true });
    }
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page: AudiencePage = await list(
        `?limit=2${cursor === null ? '' : `&cursor=${encodeURIComponent(cursor)}`}`,
      );
      seen.push(...textsOf(page));
      cursor = page.nextCursor;
    } while (cursor !== null);
    expect(seen).toEqual(textsOf(await list()));
    expect(seen.toSorted()).toEqual(['c0', 'c1', 'c2', 'c3', 'c4']);
    const refused = await call('GET', 'audience-comments?cursor=nonsense', ownerAuth);
    expect(refused.status).toBe(422);
  });

  it('makes a comment new again that was changed after the answer', async () => {
    const id = await comment({ changedMinute: 20 });
    await comment({ own: true, minute: 5, under: id });
    expect((await list()).items).toMatchObject([{ state: 'new', changed: true }]);
  });

  it('shows what a reply was written under', async () => {
    const first = await comment({ text: 'Otázka', own: true });
    await comment({ text: 'Áno', minute: 1, under: first });
    expect((await list()).items).toMatchObject([
      { text: 'Áno', under: { own: true, text: 'Otázka' }, answers: [] },
    ]);
  });

  it('says what a reader cannot see in the text', async () => {
    await comment({ text: 'Super\u200b \u202eabc' });
    expect((await list()).items[0]?.warnings).toEqual({
      hiddenCharacters: 1,
      hiddenText: null,
      textDirection: true,
    });
  });

  it('says it of the comment above and of an answer too', async () => {
    const above = await comment({ text: 'Otázka\u200b' });
    await comment({ text: 'Áno', minute: 1, under: above });
    await comment({ text: 'Odpoveď\u202e', minute: 2, own: true, under: above });
    const { items } = await list();
    const hidden = { hiddenCharacters: 1, hiddenText: null, textDirection: false };
    expect(items.find(({ text }) => text === 'Áno')).toMatchObject({
      warnings: null,
      under: { warnings: hidden },
    });
    expect(items.find(({ id }) => id === above)?.answers).toMatchObject([
      { warnings: { textDirection: true } },
    ]);
  });

  it('names where a post is live before anyone wrote', async () => {
    const page = await list(`?post=${post.post.id}`);
    expect(page.items).toEqual([]);
    expect(page.posts.map(({ destinationId }) => destinationId)).toEqual([post.publicId]);
    expect((await list(`?post=${post.post.id}`, onlyB)).posts).toEqual([]);
  });

  const readWith = (outcome: string) => sql`
    insert into audience_reads (workspace_id, destination_id, record_key, next_read_at, last_outcome)
    values (${workspaceId}, ${post.destinationId}, ${Buffer.alloc(32)}, now(), ${outcome})
  `;
  const account = (set: ReturnType<typeof sql>) =>
    sql`update social_accounts set ${set} where display_name = 'Account A'`;

  it.each([
    ['on', () => readWith('complete')],
    ['on', () => readWith('failed')],
    ['post_gone', () => readWith('post_gone')],
    ['reconnect', () => readWith('reconnect')],
    ['reconnect', () => account(sql`capabilities = '{}'`)],
    ['reconnect', () => account(sql`status = 'needs_reauth'`)],
  ])('says whether the comments are still read: %s', async (reading, prepare) => {
    await change(prepare());
    try {
      expect((await list(`?post=${post.post.id}`)).posts).toMatchObject([{ reading }]);
    } finally {
      await change(account(sql`status = 'active'`));
    }
  });

  it('says that reading ended 30 days after the post went live', async () => {
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`
        update post_destinations set published_at = now() - interval '31 days'
         where id = ${post.destinationId}
      `.execute(trx);
    });
    expect((await list(`?post=${post.post.id}`)).posts).toMatchObject([{ reading: 'ended' }]);
  });

  it('leaves out emptied comments and those under a deleted post', async () => {
    const gone = await comment();
    await change(sql`
      update audience_comments set emptied_at = now(), emptied_reason = 'gone' where id = ${internalId(gone)}
    `);
    expect((await list()).items).toEqual([]);
    await comment();
    expect((await list()).items).toHaveLength(1);
    expect((await call('DELETE', `posts/${post.post.id}`, ownerAuth)).status).toBe(204);
    expect((await list()).items).toEqual([]);
    const left = await change(sql`select 1 from audience_comments where body is not null
      and destination_id = ${post.destinationId}`);
    expect(left.rows).toEqual([]);
  });

  it('filters by channel, post and brand', async () => {
    const other = await postIn('published', { accountId: accountB });
    await comment({ text: 'on A' });
    await comment({ text: 'on B', on: other });
    expect(textsOf(await list(`?channel=${accountB}`))).toEqual(['on B']);
    expect(textsOf(await list(`?post=${post.post.id}`))).toEqual(['on A']);
    expect(textsOf(await list('?brand=none'))).toHaveLength(2);
    expect(textsOf(await list('?brand=unknown'))).toEqual([]);
    expect(textsOf(await list('?channel=unknown'))).toEqual([]);
  });
});

describe('who sees audience comments', () => {
  it('shows a restricted member only their channels, and no text of a post that goes further', async () => {
    const other = await postIn('published', { accountId: accountB });
    await comment({ text: 'on A' });
    await comment({ text: 'on B', on: other });
    const page = await list('', onlyB);
    expect(textsOf(page)).toEqual(['on B']);
    expect(page.posts[0]?.post).not.toBeNull();
    expect((await summary(onlyB)).new).toBe(1);

    await change(sql`
      insert into post_destinations (workspace_id, post_id, variant_id, social_account_id, provider, publish_type,
                                     delivery_mode, selection_source, account_label)
      select workspace_id, post_id, variant_id, ${decodePublicId('socialAccount', accountA)}, provider, publish_type,
             delivery_mode, selection_source, 'Account A'
        from post_destinations where id = ${other.destinationId}
    `);
    expect((await list('', onlyB)).posts[0]?.post).toBeNull();
  });

  it('refuses an API key and a client', async () => {
    const key = await insertGrant({ scopes: ['posts:read', 'comments:read'] });
    const client = await member(`client-${++serial}`, 'client');
    for (const auth of [key, client]) {
      for (const path of ['audience-comments', 'audience-comments/summary']) {
        expect((await call('GET', path, auth)).status).toBeGreaterThanOrEqual(401);
      }
    }
  });
});

describe('audience.set_done', () => {
  it('marks a comment as done and takes it back', async () => {
    const id = await comment();
    const marked = await done(id, { version: 1, done: true });
    expect(marked.status).toBe(200);
    expect(await marked.json()).toEqual({ id, version: 1, done: true });
    expect((await list()).items[0]?.state).toBe('done');
    const { rows } = await change(sql`
      select done_by from audience_comments where id = ${internalId(id)}
    `);
    expect(rows).toEqual([{ done_by: ownerId }]);
    await done(id, { version: 1, done: false });
    expect((await list()).items[0]?.state).toBe('new');
  });

  it('answers 409 when the text changed since the page showed it', async () => {
    const id = await comment();
    await change(sql`update audience_comments set version = 2 where id = ${internalId(id)}`);
    const refused = await done(id, { version: 1, done: true });
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('version_conflict');
  });

  it('is not for a viewer, nor for a channel out of reach', async () => {
    const id = await comment();
    expect((await done(id, { version: 1, done: true }, viewerAuth)).status).toBe(403);
    expect((await done(id, { version: 1, done: true }, onlyB)).status).toBe(403);
  });
});

describe('audience.remove', () => {
  it('empties the comment and records who did it, without its text', async () => {
    const id = await comment();
    expect((await remove(id)).status).toBe(204);
    expect((await list()).items).toEqual([]);
    const { rows } = await change(sql`
      select body, author_name, remote_id, emptied_reason from audience_comments where id = ${internalId(id)}
    `);
    expect(rows).toEqual([
      { body: null, author_name: null, remote_id: null, emptied_reason: 'removed' },
    ]);
    expect(await auditsOf(internalId(id))).toEqual([
      expect.objectContaining({ action: 'audience_comment.removed', args_summary: {} }),
    ]);
    expect((await remove(id)).status).toBe(404);
    expect((await done(id, { version: 1, done: true })).status).toBe(404);
  });

  it('leaves no text or author in the stored answers of a repeatable request', async () => {
    const id = await comment({ text: 'Zapamätateľný text' });
    await done(id, { version: 1, done: true });
    await check();
    await remove(id);
    const { rows } = await change(sql`select k::text as kept from idempotency_keys k`);
    const kept = JSON.stringify(rows);
    expect(kept).toContain(id);
    expect(kept).not.toMatch(/Zapamätateľný|jana|u-1/);
  });

  it('is for owners, admins and editors who reach the channel', async () => {
    const id = await comment();
    const contributor = await member(`contributor-${++serial}`, 'contributor');
    expect((await remove(id, contributor)).status).toBe(403);
    expect((await remove(id, onlyB)).status).toBe(403);
    expect((await done(id, { version: 1, done: true }, contributor)).status).toBe(200);
  });

  it('never removes a comment of the channel itself', async () => {
    expect((await remove(await comment({ own: true }))).status).toBe(404);
  });
});

describe('deleting the post', () => {
  it('empties its comments, and only those', async () => {
    const other = await postIn('published', { text: 'Iný príspevok' });
    const id = await comment();
    await comment({ text: 'Zostáva', on: other });
    expect((await call('DELETE', `posts/${post.post.id}`, ownerAuth)).status).toBe(204);
    expect(textsOf(await list())).toEqual(['Zostáva']);
    const { rows } = await change(sql`
      select body, author_name, emptied_reason from audience_comments where id = ${internalId(id)}
    `);
    expect(rows).toEqual([{ body: null, author_name: null, emptied_reason: 'post_deleted' }]);
  });
});

describe('audience.summary', () => {
  it('counts what is new and says when each channel was read', async () => {
    await comment();
    await done(await comment(), { version: 1, done: true });
    await change(sql`
      insert into audience_reads (workspace_id, destination_id, record_key, next_read_at, last_outcome,
                                  last_complete_at)
      values (${workspaceId}, ${post.destinationId}, ${Buffer.alloc(32)}, now(), 'complete',
              '2026-12-01 10:00Z')
    `);
    const body = await summary();
    expect(body.new).toBe(1);
    expect(body.channels.find(({ accountId }) => accountId === accountA)).toEqual({
      accountId: accountA,
      provider: 'fake',
      accountLabel: 'Account A',
      reconnect: false,
      livePosts: 1,
      lastReadAt: '2026-12-01T10:00:00.000Z',
    });
  });

  it('asks to reconnect a channel without the permission or with a refused read', async () => {
    await change(
      sql`update social_accounts set capabilities = '{}' where display_name = 'Account B'`,
    );
    await change(sql`
      insert into audience_reads (workspace_id, destination_id, record_key, next_read_at, last_outcome)
      values (${workspaceId}, ${post.destinationId}, ${Buffer.alloc(32)}, now(), 'reconnect')
    `);
    const { channels } = await summary();
    const asked = channels.filter(({ reconnect }) => reconnect);
    expect(asked.map(({ accountLabel }) => accountLabel)).toEqual(['Account A', 'Account B']);
  });

  it('lists no channel of a network whose comments Kronaut can’t read', async () => {
    fake.offerAudience(undefined);
    try {
      expect((await summary()).channels).toEqual([]);
    } finally {
      fake.offerAudience({ capability: 'comments' });
    }
  });
});

describe('audience.check', () => {
  const queued = async () => {
    const { rows } = await change(sql`
      select payload from graphile_worker._private_jobs j
        join graphile_worker._private_tasks t on t.id = j.task_id
       where t.identifier = 'audience_check'
    `);
    return rows;
  };

  it('queues a check of each channel with live posts, once in five minutes', async () => {
    const first = await check();
    expect(first.status).toBe(202);
    expect(await first.json()).toEqual({ channelIds: [accountA], reconnectIds: [] });
    expect(await queued()).toEqual([
      { payload: { workspaceId, accountId: decodePublicId('socialAccount', accountA) } },
    ]);
    const second = await check({ channelId: accountA });
    expect(second.status).toBe(429);
    expect(second.headers.get('Retry-After')).toBe('300');
  });

  it('names the channels that have to be connected again first', async () => {
    await postIn('published', { accountId: accountB });
    await change(
      sql`update social_accounts set status = 'needs_reauth' where display_name = 'Account A'`,
    );
    try {
      expect(await (await check()).json()).toEqual({
        channelIds: [accountB],
        reconnectIds: [accountA],
      });
    } finally {
      await change(
        sql`update social_accounts set status = 'active' where display_name = 'Account A'`,
      );
    }
  });

  it('asks for nothing on a channel out of reach or without live posts', async () => {
    const empty = await insertAccount(`empty-${++serial}`);
    expect(await (await check({}, onlyB)).json()).toEqual({ channelIds: [], reconnectIds: [] });
    expect(await (await check({ channelId: empty })).json()).toEqual({
      channelIds: [],
      reconnectIds: [],
    });
  });
});
