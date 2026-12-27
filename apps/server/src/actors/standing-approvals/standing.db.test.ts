import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  CLI,
  call,
  create,
  createUser,
  doc,
  draft,
  errorOf,
  inMinutes,
  insertGrant,
  internal,
  jobRunAt,
  login,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { notificationsFor, setPolicy } from '../../steps/approvals/testing.ts';

let test: TestDatabase;

interface Key {
  readonly auth: Auth;
  readonly id: string;
  readonly publicId: string;
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

async function newKey(): Promise<Key> {
  const auth = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  return { auth, id: row.id, publicId: encodePublicId('grant', row.id) };
}

function tomorrowAt(hour: number): string {
  const day = Temporal.Now.plainDateISO(TZ).add({ days: 1 });
  return day.toPlainDateTime({ hour }).toString();
}

function inDays(days: number): string {
  return Temporal.Now.instant()
    .add({ hours: 24 * days })
    .toString();
}

function grantCall(key: Key, body: object = {}, auth: Auth = ownerAuth) {
  return call('POST', 'standing-approvals', auth, {
    grantId: key.publicId,
    channelIds: [accountA],
    windowEnd: inDays(7),
    ...body,
  });
}

async function granted(key: Key, body: object = {}): Promise<{ id: string; used: number }> {
  const response = await grantCall(key, body);
  expect(response.status).toBe(201);
  const { items } = (await response.json()) as { items: { id: string; used: number }[] };
  const [first] = items;
  if (first === undefined) throw new Error('nothing was granted');
  return first;
}

async function keyPost(key: Key): Promise<PostDto> {
  return await create(key.auth, draft());
}

function scheduleAt(post: PostDto, key: Key, scheduleLocal: string) {
  return scheduleCall(post, { mode: 'instant', scheduleLocal, scheduleTz: TZ }, key.auth);
}

function bindingOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'standing_approval_id'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

function markLive(post: PostDto, state: 'confirmed' | 'unconfirmed' | 'sending' = 'confirmed') {
  return owner.withActor(SYSTEM, async (trx) => {
    const dest = await trx
      .selectFrom('post_destinations')
      .select('id')
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('destination_items')
      .values({
        workspace_id: workspaceId,
        destination_id: dest.id,
        position: 0,
        role: 'main',
        state,
        remote_id: state === 'confirmed' ? 'live-1' : null,
        send_started_at: new Date(),
        confirmed_at: state === 'confirmed' ? new Date() : null,
      })
      .execute();
  });
}

describe('granting', () => {
  it('is refused to an API key, even the one it would cover', async () => {
    const key = await newKey();
    expect([401, 403]).toContain((await grantCall(key, {}, key.auth)).status);
    expect([401, 403]).toContain((await call('GET', 'standing-approvals', key.auth)).status);
  });

  it('allows one live grant per key and channel, and a new one after a revoke', async () => {
    const key = await newKey();
    const first = await granted(key);
    expect((await grantCall(key)).status).toBe(409);
    const revoked = await call('POST', `standing-approvals/${first.id}/revoke`, ownerAuth);
    expect(revoked.status).toBe(204);
    expect((await call('POST', `standing-approvals/${first.id}/revoke`, ownerAuth)).status).toBe(
      204,
    );
    await granted(key);
  });

  it("lists only a restricted member's channels", async () => {
    await granted(await newKey());
    const theirs = await granted(await newKey(), { channelIds: [accountB] });
    const memberId = await createUser('standing-scoped');
    await owner.withActor(CLI, async (trx) => {
      await trx
        .insertInto('memberships')
        .values({
          workspace_id: workspaceId,
          user_id: memberId,
          role: 'viewer',
          resource_scope: 'restricted',
        })
        .execute();
      await trx
        .insertInto('access_scopes')
        .values({
          workspace_id: workspaceId,
          user_id: memberId,
          social_account_id: decodePublicId('socialAccount', accountB) ?? '',
        })
        .execute();
    });
    const listed = await call('GET', 'standing-approvals', await login('standing-scoped'));
    expect(listed.status).toBe(200);
    const { items } = (await listed.json()) as { items: { id: string }[] };
    expect(items.map((item) => item.id)).toEqual([theirs.id]);
    const all = await call('GET', 'standing-approvals', ownerAuth);
    expect(((await all.json()) as { items: unknown[] }).items.length).toBeGreaterThan(0);
  });

  it('refuses a window past 90 days and a policy that asks for two approvals', async () => {
    const key = await newKey();
    expect((await grantCall(key, { windowEnd: inDays(91) })).status).toBe(422);
    await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: true });
    expect((await grantCall(key)).status).toBe(422);
  });
});

describe('scheduling under a standing approval', () => {
  it('needs a standing approval for the key, then schedules and tells the granter', async () => {
    const key = await newKey();
    const post = await keyPost(key);
    expect((await scheduleAt(post, key, inMinutes(120))).status).toBe(403);
    const standing = await granted(key);
    const response = await scheduleAt(post, key, inMinutes(120));
    expect(response.status).toBe(200);
    expect(await bindingOf(post)).toMatchObject({ state: 'scheduled' });
    expect((await bindingOf(post)).standing_approval_id).not.toBeNull();
    expect(await notificationsFor(ownerId, 'standing_approval.used', post)).toHaveLength(1);
    const listed = await call('GET', `standing-approvals?grant=${key.publicId}`, ownerAuth);
    const { items } = (await listed.json()) as { items: { id: string; used: number }[] };
    expect(items).toEqual([expect.objectContaining({ id: standing.id, used: 1 })]);
  });

  it('refuses a time outside the window and over the daily cap', async () => {
    const key = await newKey();
    await granted(key, { dailyCap: 1, windowEnd: inDays(2) });
    const late = await keyPost(key);
    const outside = Temporal.PlainDateTime.from(inMinutes(120)).add({ days: 5 }).toString();
    expect((await scheduleAt(late, key, outside)).status).toBe(403);
    const first = await keyPost(key);
    expect((await scheduleAt(first, key, tomorrowAt(10))).status).toBe(200);
    const second = await keyPost(key);
    expect((await scheduleAt(second, key, tomorrowAt(11))).status).toBe(403);
  });

  it('keeps counting a canceled post that already went out toward the cap', async () => {
    const key = await newKey();
    await granted(key, { dailyCap: 1 });
    const first = await keyPost(key);
    const response = await scheduleAt(first, key, tomorrowAt(10));
    expect(response.status).toBe(200);
    await markLive(first);
    const scheduled = (await response.json()) as PostDto;
    const canceled = await call('POST', `posts/${first.id}/cancel`, ownerAuth, {
      expectedVersion: scheduled.version,
    });
    expect(canceled.status).toBe(200);
    const kept = await bindingOf(first);
    expect(kept.state).toBe('canceled');
    expect(kept.standing_approval_id).not.toBeNull();
    const second = await keyPost(key);
    expect((await scheduleAt(second, key, tomorrowAt(11))).status).toBe(403);
  });

  async function cancelThenEdit(state: 'unconfirmed' | 'sending') {
    const key = await newKey();
    await granted(key, { dailyCap: 1 });
    const first = await keyPost(key);
    const response = await scheduleAt(first, key, tomorrowAt(10));
    await markLive(first, state);
    const scheduled = (await response.json()) as PostDto;
    const canceled = await call('POST', `posts/${first.id}/cancel`, ownerAuth, {
      expectedVersion: scheduled.version,
    });
    const after = (await canceled.json()) as PostDto;
    const edited = await call('PATCH', `posts/${first.id}`, key.auth, {
      expectedVersion: after.version,
      ...draft(),
    });
    const second = await scheduleAt(await keyPost(key), key, tomorrowAt(11));
    return { first, edited, second };
  }

  it('keeps a canceled post that may have gone out from being edited back into a draft', async () => {
    const { first, edited, second } = await cancelThenEdit('unconfirmed');
    expect((await errorOf(edited)).code).toBe('destination_live');
    expect((await bindingOf(first)).standing_approval_id).not.toBeNull();
    expect(second.status).toBe(403);
  });

  it('frees the place of a canceled post whose only item was never sent', async () => {
    const { edited, second } = await cancelThenEdit('sending');
    expect(edited.status).toBe(200);
    expect(second.status).toBe(200);
  });

  it('does not cover publishing at once', async () => {
    const key = await newKey();
    await granted(key);
    const post = await keyPost(key);
    expect((await scheduleCall(post, { mode: 'asap' }, key.auth)).status).toBe(403);
  });

  it("covers only the key's own posts", async () => {
    const key = await newKey();
    const other = await newKey();
    await granted(key);
    const theirs = await keyPost(other);
    expect((await scheduleAt(theirs, key, inMinutes(120))).status).toBe(403);
    const persons = await create(ownerAuth, draft());
    expect((await scheduleAt(persons, key, inMinutes(120))).status).toBe(403);
    const mine = await keyPost(key);
    const edited = await call('PATCH', `posts/${mine.id}`, other.auth, {
      expectedVersion: mine.version,
      items: [{ doc: doc('rewritten by another key') }],
    });
    expect(edited.status).toBe(200);
    const after = (await edited.json()) as PostDto;
    expect((await scheduleAt(after, key, inMinutes(120))).status).toBe(403);
    const own = await keyPost(key);
    const rewritten = await call('PATCH', `posts/${own.id}`, key.auth, {
      expectedVersion: own.version,
      items: [{ doc: doc('rewritten by the same key') }],
    });
    const ownAfter = (await rewritten.json()) as PostDto;
    expect((await scheduleAt(ownAfter, key, inMinutes(120))).status).toBe(200);
  });

  it("sends the key's post back to draft when a person moves it", async () => {
    const key = await newKey();
    await granted(key);
    const post = await keyPost(key);
    const response = await scheduleAt(post, key, inMinutes(120));
    const scheduled = (await response.json()) as PostDto;
    const moved = await call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
      expectedVersion: scheduled.version,
      scheduleLocal: inMinutes(180),
      scheduleTz: TZ,
    });
    expect(moved.status).toBe(200);
    expect(await bindingOf(post)).toEqual({
      state: 'draft',
      state_reason: 'approval_voided',
      standing_approval_id: null,
    });
    expect(await notificationsFor(ownerId, 'standing_approval.voided', post)).toHaveLength(1);
  });
});

describe('ending the cover', () => {
  it('voids scheduled posts at once when the standing approval is revoked', async () => {
    const key = await newKey();
    const standing = await granted(key);
    const post = await keyPost(key);
    expect((await scheduleAt(post, key, inMinutes(120))).status).toBe(200);
    expect((await call('POST', `standing-approvals/${standing.id}/revoke`, ownerAuth)).status).toBe(
      204,
    );
    expect(await bindingOf(post)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
    });
    const voided = (await (await call('GET', `posts/${post.id}`, ownerAuth)).json()) as PostDto;
    expect((await scheduleAt(voided, key, inMinutes(120))).status).toBe(403);
  });

  it('stops a destination with a live item as blocked instead of voiding it', async () => {
    const key = await newKey();
    const standing = await granted(key);
    const post = await keyPost(key);
    expect((await scheduleAt(post, key, inMinutes(120))).status).toBe(200);
    await markLive(post);
    const revoked = await call('POST', `standing-approvals/${standing.id}/revoke`, ownerAuth);
    expect(revoked.status).toBe(204);
    const kept = await bindingOf(post);
    expect(kept).toMatchObject({ state: 'blocked', state_reason: 'policy_denied' });
    expect(kept.standing_approval_id).not.toBeNull();
  });

  it('voids scheduled posts at once when the key is revoked', async () => {
    const key = await newKey();
    await granted(key);
    const post = await keyPost(key);
    expect((await scheduleAt(post, key, inMinutes(120))).status).toBe(200);
    expect((await call('POST', `grants/${key.publicId}/revoke`, ownerAuth)).status).toBe(204);
    expect(await bindingOf(post)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
    });
  });
});

const ENDED = ['destination.draft', 'destination.approval_voided', 'destination.blocked'];

function destinationOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'version', 'standing_approval_id'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

function written(id: string, post: PostDto) {
  return owner.withActor(SYSTEM, async (trx) => ({
    row: await trx
      .selectFrom('post_destinations')
      .select((eb) => [
        eb('frozen_at', 'is not', null).as('frozen'),
        eb('scheduled_at', 'is not', null).as('timed'),
      ])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
    audits: await trx
      .selectFrom('audit_events')
      .select([
        ...(['action', 'actor_kind', 'actor_id', 'surface', 'error_code'] as const),
        ...(['args_summary', 'decision', 'policy_version'] as const),
      ])
      .where('resource_id', '=', id)
      .where('action', 'in', ENDED)
      .execute(),
    events: (
      await trx.selectFrom('webhook_events').select('type').where('subject_id', '=', id).execute()
    ).map((event) => event.type),
    items: (
      await trx
        .selectFrom('destination_items')
        .select('position')
        .where('destination_id', '=', id)
        .execute()
    ).length,
    notices: (await notificationsFor(ownerId, 'standing_approval.voided', post)).map(
      (notice) => notice.dedupe_key,
    ),
  }));
}

async function revokedAfter(live: 'confirmed' | 'sending') {
  const key = await newKey();
  const standing = await granted(key);
  const post = await keyPost(key);
  expect((await scheduleAt(post, key, inMinutes(120))).status).toBe(200);
  await markLive(post, live);
  const before = await destinationOf(post);
  const revoked = await call('POST', `standing-approvals/${standing.id}/revoke`, ownerAuth);
  expect(revoked.status).toBe(204);
  return { post, before };
}

describe('what a revoke writes when the cover ends', () => {
  it('unfreezes a voided destination, drops its items and job, and audits the revoker', async () => {
    const { post, before } = await revokedAfter('sending');
    expect(await jobRunAt(before.id)).toBeUndefined();
    expect(await written(before.id, post)).toEqual({
      row: { frozen: false, timed: false },
      audits: [
        {
          action: 'destination.approval_voided',
          actor_kind: 'user',
          actor_id: ownerId,
          surface: 'ui',
          error_code: 'approval_voided',
          args_summary: {
            approval_source: 'standing',
            standing_approval_id: before.standing_approval_id,
          },
          decision: 'allow',
          policy_version: expect.any(Number),
        },
      ],
      events: [],
      items: 0,
      notices: [`standing_voided:${before.id}:${before.version}`],
    });
  });

  it('blocks a live destination with its freeze and items kept, and sends the event', async () => {
    const { post, before } = await revokedAfter('confirmed');
    expect(await jobRunAt(before.id)).toBeUndefined();
    expect(await written(before.id, post)).toEqual({
      row: { frozen: true, timed: true },
      audits: [
        {
          action: 'destination.blocked',
          actor_kind: 'user',
          actor_id: ownerId,
          surface: 'ui',
          error_code: 'policy_denied',
          args_summary: {
            approval_source: 'standing',
            standing_approval_id: before.standing_approval_id,
          },
          decision: 'allow',
          policy_version: expect.any(Number),
        },
      ],
      events: ['destination.blocked'],
      items: 1,
      notices: [`standing_voided:${before.id}:${before.version}`],
    });
  });
});

describe('the database guard', () => {
  it('lets no one but a person grant, and allows only a single revoke after that', async () => {
    const key = await newKey();
    const standing = await granted(key);
    expect(standing.used).toBe(0);
    const asGrant = owner.withActor({ kind: 'grant', id: key.id }, (trx) =>
      sql`insert into standing_approvals (workspace_id, grant_id, social_account_id,
            granted_by_user_id, window_start, window_end, daily_cap)
          select ${workspaceId}::uuid, ${key.id}::uuid, social_account_id, ${ownerId}::uuid,
            now(), now() + interval '1 day', 1
            from standing_approvals limit 1`.execute(trx),
    );
    await expect(asGrant).rejects.toThrow(/only a person/);
    const widen = owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
      sql`update standing_approvals set daily_cap = daily_cap + 1
           where workspace_id = ${workspaceId}::uuid`.execute(trx),
    );
    await expect(widen).rejects.toThrow(/only be revoked/);
  });
});
