import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { image, insertFile } from '../../flow/posts/draft/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  errorOf,
  grantAuth,
  insertAccount,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  scheduled,
  startPosts,
  stopPosts,
  viewerAuth,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { insertSend } from '../../records/sends/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
import { assign, newBrand } from '../../steps/brands/testing.ts';
import { act, auditsOf, destinationRow, type InState, moveTo, ok, postIn } from './testing.ts';

let test: TestDatabase;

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

const run = (query: ReturnType<typeof sql>) => owner.withActor(SYSTEM, (trx) => query.execute(trx));

// As the broker leaves it once the video is live.
async function waiting(
  { destinationId }: InState,
  extra: { tryId?: string; doubt?: boolean } = {},
) {
  await owner.withActor(SYSTEM, async (trx) => {
    const sendId = await insertSend(trx, destinationId, { state: 'confirmed' });
    await sql`insert into destination_covers (workspace_id, destination_id, send_id, sent_at, state, waits_for,
                try_id, try_at, doubt)
              values (${workspaceId}, ${destinationId}, ${sendId}, now(), 'waiting', 'quota', ${extra.tryId ?? null},
                ${extra.tryId === undefined ? null : sql`now()`}, ${extra.doubt === true})`.execute(
      trx,
    );
  });
}

async function live(extra: Parameters<typeof waiting>[1] = {}): Promise<InState> {
  const target = await postIn('published');
  await waiting(target, extra);
  return target;
}

const stop = (target: InState, auth: Auth = ownerAuth) =>
  call('POST', `posts/${target.post.id}/destinations/${target.publicId}/stop-cover`, auth);

async function read({ post }: InState): Promise<PostDto> {
  return await ok(await call('GET', `posts/${post.id}`, ownerAuth));
}

const resultOf = async (target: InState) => (await read(target)).destinations[0]?.coverResult;

describe('destinations.stop_cover', () => {
  it('stops a waiting cover once, and records who did', async () => {
    const target = await live();
    expect(await resultOf(target)).toMatchObject({
      state: 'waiting',
      reason: null,
      waitsFor: 'quota',
      maybeSet: false,
      stopping: false,
    });
    const post = await ok(await stop(target));
    expect(post.destinations[0]).toMatchObject({
      state: 'published',
      coverResult: { state: 'stopped', reason: 'person' },
    });
    expect(post.version).toBeGreaterThan(target.post.version);
    expect(await auditsOf(target.destinationId)).toContainEqual(
      expect.objectContaining({
        action: 'destination.cover_stopped',
        actor_kind: 'user',
        outcome: 'ok',
      }),
    );
    expect(await errorOf(await stop(target))).toMatchObject({ code: 'conflict' });
  });

  it('lets the try under way finish', async () => {
    const target = await live({ tryId: '00000000-0000-4000-8000-000000000001', doubt: true });
    const post = await ok(await stop(target));
    expect(post.destinations[0]?.coverResult).toMatchObject({ state: 'waiting', stopping: true });
    expect(post.destinations[0]?.coverResult).toMatchObject({ waitsFor: null });
  });

  it('is only for a person who may schedule the post', async () => {
    const target = await live();
    expect((await stop(target, grantAuth)).status).toBe(401);
    expect((await stop(target, viewerAuth)).status).toBe(403);
    expect(await resultOf(target)).toMatchObject({ state: 'waiting' });
  });

  it('answers 409 for a post without a waiting cover', async () => {
    const response = await stop(await postIn('published'));
    expect(response.status).toBe(409);
  });
});

describe('the result of an ended cover', () => {
  it.each([
    [sql`state = 'not_set', reason = 'picture_refused'`, 'not_set', false],
    [sql`state = 'stopped', reason = 'person'`, 'stopped', true],
    [sql`state = 'unclear', reason = 'time_up'`, 'unclear', true],
  ])('has the open answer only where it still counts, and nothing to wait for', async (...row) => {
    const [end, state, maybeSet] = row;
    const target = await live({ doubt: true });
    await owner.withActor(SYSTEM, (trx) =>
      sql`update destination_covers set ${end}, settled_at = now()
           where destination_id = ${target.destinationId}`.execute(trx),
    );
    expect(await resultOf(target)).toMatchObject({ state, maybeSet, waitsFor: null });
  });
});

describe('the list of posts', () => {
  it('holds the result of the cover', async () => {
    const target = await live();
    const { scheduled_at: at } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('post_destinations')
        .select('scheduled_at')
        .where('id', '=', target.destinationId)
        .executeTakeFirstOrThrow(),
    );
    const day = Temporal.Instant.fromEpochMilliseconds(at?.getTime() ?? 0);
    const range = `from=${day.subtract({ hours: 1 })}&to=${day.add({ hours: 1 })}`;
    const response = await call('GET', `posts?${range}`, ownerAuth);
    const { items } = (await response.json()) as { items: PostDto[] };
    const listed = items.find(({ id }) => id === target.post.id);
    expect(listed?.destinations[0]?.coverResult).toMatchObject({ state: 'waiting' });
  });
});

describe('a video that Kronaut never found', () => {
  async function marked(provider: string, cover: object | null) {
    const accountId = await insertAccount(
      `On ${provider} ${cover === null}`,
      workspaceId,
      provider,
    );
    const video = { mediaId: await insertFile({ kind: 'video', mime: 'video/mp4' }) };
    const media = [cover === null ? video : { ...video, cover }];
    const post = await create(ownerAuth, {
      items: [{ doc: doc('Harbour'), media }],
      destinations: [{ accountId, publishType: provider === 'youtube' ? 'video' : 'reel' }],
    });
    const target = await postIn('unconfirmed');
    const frozen = cover === null ? [{}] : [{ cover }];
    await owner.withActor(SYSTEM, async (trx) => {
      await insertSend(trx, target.destinationId, { state: 'open' });
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update destination_sends set media = ${JSON.stringify(frozen)}::jsonb
                 where destination_id = ${target.destinationId}`.execute(trx);
      await sql`update post_destinations set provider = ${provider},
                       publish_type = ${post.destinations[0]?.publishType}
                 where id = ${target.destinationId}`.execute(trx);
    });
    const done = await ok(await act(target, 'mark-published'));
    return done.destinations[0]?.coverResult;
  }

  it('says that the cover is not set once a person marked it as published', async () => {
    const cover = { mediaId: await image() };
    expect(await marked('youtube', cover)).toMatchObject({
      state: 'not_set',
      reason: 'video_unknown',
      maybeSet: false,
    });
  });

  it('says nothing without a cover, or where the network takes it with the post', async () => {
    expect(await marked('youtube', null)).toBeNull();
    expect(await marked('instagram', { mediaId: await image() })).toBeNull();
  });
});

const policyOf = (mode: string) => ({
  mode,
  requiredApprovals: 1,
  allowSelfApproval: true,
  allowReviewerLinks: true,
  rescheduleToleranceMin: 30,
});

async function underStanding(target: InState) {
  await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  const grantId = encodePublicId('grant', row.id);
  const granted = await call('POST', 'standing-approvals', ownerAuth, {
    grantId,
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant().add({ hours: 72 }).toString(),
  });
  expect(granted.status).toBe(201);
  const { items } = (await granted.json()) as { items: { id: string }[] };
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update post_destinations d
        set scheduled_by_user_id = null, scheduled_by_grant_id = s.grant_id, standing_approval_id = s.id,
            published_at = coalesce(d.published_at, now())
       from standing_approvals s
      where d.id = ${target.destinationId} and s.workspace_id = d.workspace_id and s.grant_id = ${row.id}`.execute(
      trx,
    );
  });
  const paths = {
    key: `grants/${grantId}`,
    'standing approval': `standing-approvals/${items[0]?.id}`,
  };
  return { target, paths };
}

describe('a right that ends', () => {
  it('ends the cover at once when the approval rules get stricter', async () => {
    const target = await live();
    const put = (mode: string) => call('PUT', 'approval-policy', ownerAuth, policyOf(mode));
    expect((await put('none')).status).toBe(200);
    expect(await resultOf(target)).toMatchObject({ state: 'waiting' });
    expect((await put('required')).status).toBe(200);
    expect((await put('none')).status).toBe(200);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it('ends the cover at once when the channel moves to a brand with stricter rules', async () => {
    const strict = await newBrand('Strict');
    const path = `approval-policy/brands/${strict.id}`;
    expect((await call('PUT', path, ownerAuth, policyOf('required'))).status).toBe(200);
    const target = await live();
    await assign(accountA, strict);
    await assign(accountA, null);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it('ends the cover at once when another channel of the post moves to a stricter brand', async () => {
    const strict = await newBrand('Strict elsewhere');
    await call('PUT', `approval-policy/brands/${strict.id}`, ownerAuth, policyOf('required'));
    const post = await scheduled(
      await create(ownerAuth, {
        items: [{ doc: doc('Harbour') }],
        destinations: [accountA, accountB].map((accountId) => ({ accountId, publishType: 'post' })),
      }),
    );
    const publicId = post.destinations.find((d) => d.accountId === accountA)?.id ?? '';
    const destinationId = decodePublicId('destination', publicId) ?? '';
    await moveTo(destinationId, 'published');
    const target = { post, destinationId, publicId, version: 0 };
    await waiting(target);
    await assign(accountB, strict);
    await assign(accountB, null);
    const { destinations } = await read(target);
    const [cover] = destinations.flatMap((d) => (d.id === publicId ? [d.coverResult] : []));
    expect(cover).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it('ends the cover at once when the brand of its disconnected channel is archived', async () => {
    const lax = await newBrand('Lax');
    await call('PUT', `approval-policy/brands/${lax.id}`, ownerAuth, policyOf('none'));
    await assign(accountA, lax);
    const target = await live();
    await setPolicy({ mode: 'required' });
    await run(sql`update social_accounts set status = 'disconnected' where brand_id is not null`);
    const archived = await call('PATCH', `brands/${lax.id}`, ownerAuth, { archived: true });
    await run(sql`update social_accounts set status = 'active' where status = 'disconnected'`);
    expect(archived.status).toBe(200);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it.each(['key', 'standing approval'] as const)(
    'ends the cover at once when the %s is revoked',
    async (what) => {
      const { target, paths } = await underStanding(await live());
      expect((await call('POST', `${paths[what]}/revoke`, ownerAuth)).status).toBe(204);
      expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
      expect((await destinationRow(target.destinationId)).state).toBe('published');
    },
  );
});

async function dropStanding({ destinationId }: InState) {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update post_destinations set standing_approval_id = null
               where id = ${destinationId}`.execute(trx);
  });
}

describe('a key that scheduled without a standing approval', () => {
  it('ends the cover at once when it is revoked', async () => {
    const { target, paths } = await underStanding(await live());
    await dropStanding(target);
    expect((await call('POST', `${paths.key}/revoke`, ownerAuth)).status).toBe(204);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });
});

describe('the rules of the brand of a canceled channel whose video is live', () => {
  async function canceledUnderStanding() {
    const inChain = await postIn('chain_next');
    await waiting(inChain);
    const { target, paths } = await underStanding(inChain);
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`insert into destination_items (workspace_id, destination_id, position, role, state, send_started_at,
                  confirmed_at, remote_id)
                values (${workspaceId}, ${target.destinationId}, 0, 'main', 'confirmed', now(), now(), 'r-1')`.execute(
        trx,
      );
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update posts p set created_by_grant_id = d.scheduled_by_grant_id
                  from post_destinations d where d.id = ${target.destinationId} and p.id = d.post_id`.execute(
        trx,
      );
    });
    const post = await ok(await act(target, 'cancel'));
    expect(post.destinations[0]).toMatchObject({
      state: 'canceled',
      coverResult: { state: 'waiting' },
    });
    return { target, paths };
  }

  it.each([
    ['ends', 1, 2, 'not_set'],
    ['keeps', 2, 1, 'waiting'],
  ])('%s the right of its standing approval', async (what, workspace, brand, state) => {
    const own = await newBrand(`Own ${what}`);
    const put = (path: string, requiredApprovals: number) =>
      call('PUT', path, ownerAuth, { ...policyOf('required'), requiredApprovals });
    expect((await put(`approval-policy/brands/${own.id}`, brand)).status).toBe(200);
    const { target } = await canceledUnderStanding();
    await run(sql`update approval_policies set mode = 'required', required_approvals = ${workspace}
                   where brand_id is null`);
    await assign(accountA, own);
    const result = await resultOf(target);
    await run(sql`update social_accounts set brand_id = null`);
    expect(result?.state).toBe(state);
  });

  it.each([
    ['key', ''],
    ['standing approval', ''],
    ['key', ', also without a standing approval'],
  ] as const)('ends when its %s is revoked%s', async (what, alone) => {
    const { target, paths } = await canceledUnderStanding();
    if (alone !== '') await dropStanding(target);
    expect((await call('POST', `${paths[what]}/revoke`, ownerAuth)).status).toBe(204);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });
});

describe('a right that ends while the cover is looked at', () => {
  const requestWaits = (trx: TenantDb) =>
    vi.waitFor(async () => {
      const { rows } = await sql`select 1 from pg_stat_activity
        where datname = current_database() and wait_event_type = 'Lock'`.execute(trx);
      expect(rows).toHaveLength(1);
    });

  async function standingOf({ destinationId }: InState): Promise<string> {
    const row = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('post_destinations')
        .select('standing_approval_id')
        .where('id', '=', destinationId)
        .executeTakeFirstOrThrow(),
    );
    return row.standing_approval_id ?? '';
  }

  // The locks of a look, taken while the other request already waits for one of them.
  async function during({ post, destinationId }: InState, request: () => Promise<Response>) {
    const id = internal(post.id);
    let answer: Promise<Response> | undefined;
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`select 1 from posts where id = ${id} for no key update`.execute(trx);
      answer = request();
      await requestWaits(trx);
      await sql`select 1 from destination_covers where destination_id = ${destinationId}
                 for update`.execute(trx);
      await sql`select 1 from standing_approvals
                 where id = (select standing_approval_id from post_destinations
                              where id = ${destinationId}) for update`.execute(trx);
    });
    return await answer;
  }

  it('revokes the approval, also with a part of the post still to come', async () => {
    const waits = await postIn('chain_next');
    await waiting(waits);
    const { target, paths } = await underStanding(waits);
    const answer = await during(target, () =>
      call('POST', `${paths['standing approval']}/revoke`, ownerAuth),
    );
    expect(answer?.status).toBe(204);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });

  it.each(['its own', 'the other'])(
    'takes several approvals in one order, each post under %s',
    async (which) => {
      const targets = [await postIn('published'), await postIn('published')];
      for (const target of targets) {
        await underStanding(target);
        await waiting(target);
      }
      const ids = await Promise.all(targets.map(standingOf));
      if (which === 'the other') {
        for (const [index, { destinationId }] of targets.entries()) {
          await owner.withActor(SYSTEM, async (trx) => {
            await sql`set local session_replication_role = replica`.execute(trx);
            await sql`update post_destinations set standing_approval_id = ${ids[1 - index]}
                       where id = ${destinationId}`.execute(trx);
          });
        }
      }
      const [low, high] = ids.toSorted();
      const lock = (id = '') => sql`select 1 from standing_approvals where id = ${id} for update`;
      let answer: Promise<Response> | undefined;
      await owner.withActor(SYSTEM, async (trx) => {
        await lock(low).execute(trx);
        answer = call('PUT', 'approval-policy', ownerAuth, policyOf('required'));
        await requestWaits(trx);
        await lock(high).execute(trx);
      });
      expect((await answer)?.status).toBe(200);
    },
  );

  it('makes the approval rules stricter', async () => {
    const { target } = await underStanding(await live());
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update standing_approvals set revoked_at = now(), revoked_by_user_id = granted_by_user_id
                 where workspace_id = ${workspaceId} and revoked_at is null`.execute(trx);
    });
    const answer = await during(target, () =>
      call('PUT', 'approval-policy', ownerAuth, policyOf('required')),
    );
    expect(answer?.status).toBe(200);
    expect(await resultOf(target)).toMatchObject({ state: 'not_set', reason: 'right_ended' });
  });
});

describe('closing the workspace', () => {
  it('ends the covers that wait', async () => {
    const target = await live({ doubt: true });
    const { name } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('workspaces')
        .select('name')
        .where('id', '=', workspaceId)
        .executeTakeFirstOrThrow(),
    );
    expect((await call('POST', 'deletion', ownerAuth, { name })).status).toBe(200);
    const row = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('destination_covers')
        .select(['state', 'reason'])
        .where('destination_id', '=', target.destinationId)
        .executeTakeFirstOrThrow(),
    );
    expect(row).toEqual({ state: 'unclear', reason: 'workspace_closed' });
    await run(sql`update workspaces set deletion_requested_at = null where id = ${workspaceId}`);
  });
});
