import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import {
  type Auth,
  accountA,
  call,
  create,
  draft,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  requested,
  SYSTEM,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../testing.ts';
import type { PostDto } from './dto.ts';

let test: TestDatabase;
let approver: Member;

interface Key {
  readonly auth: Auth;
  readonly publicId: string;
}

interface Bound {
  readonly id: string;
  readonly standingApprovalId?: unknown;
}

interface ListResponse {
  readonly items: { readonly id: string; readonly destinations: Bound[] }[];
}

interface NeedsActionResponse {
  readonly items: { readonly destinationId: string; readonly standingApprovalId?: unknown }[];
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('standing-read-approver', true);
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
  return { auth, publicId: encodePublicId('grant', row.id) };
}

async function granted(key: Key): Promise<{ id: string }> {
  const response = await call('POST', 'standing-approvals', ownerAuth, {
    grantId: key.publicId,
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant()
      .add({ hours: 24 * 7 })
      .toString(),
  });
  expect(response.status).toBe(201);
  const { items } = (await response.json()) as { items: { id: string }[] };
  return { id: items[0]?.id ?? '' };
}

async function keyPost(key: Key): Promise<PostDto> {
  return await create(key.auth, draft());
}

async function scheduleAt(post: PostDto, key: Key, scheduleLocal: string): Promise<PostDto> {
  const response = await scheduleCall(
    post,
    { mode: 'instant', scheduleLocal, scheduleTz: TZ },
    key.auth,
  );
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

function markLive(post: PostDto) {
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
        state: 'confirmed',
        remote_id: 'live-1',
        send_started_at: new Date(),
        confirmed_at: new Date(),
      })
      .execute();
  });
}

async function standingInGet(post: PostDto, auth: Auth = ownerAuth): Promise<unknown[]> {
  const response = await call('GET', `posts/${post.id}`, auth);
  expect(response.status).toBe(200);
  const body = (await response.json()) as { destinations: Bound[] };
  return body.destinations.map((d) => {
    expect(d).toHaveProperty('standingApprovalId');
    return d.standingApprovalId;
  });
}

async function standingInList(post: PostDto, query: string): Promise<unknown[]> {
  const response = await call('GET', `posts?${query}`, ownerAuth);
  expect(response.status).toBe(200);
  const body = (await response.json()) as ListResponse;
  const item = body.items.find((i) => i.id === post.id);
  expect(item).toBeDefined();
  return (item?.destinations ?? []).map((d) => {
    expect(d).toHaveProperty('standingApprovalId');
    return d.standingApprovalId;
  });
}

function aroundNow(): string {
  const now = Temporal.Now.instant();
  const from = now.subtract({ hours: 24 }).toString();
  const to = now.add({ hours: 48 }).toString();
  return `from=${from}&to=${to}`;
}

describe('standingApprovalId on post reads', () => {
  it('shows the standing approval that covers a key-scheduled destination', async () => {
    const key = await newKey();
    const standing = await granted(key);
    const post = await keyPost(key);
    await scheduleAt(post, key, inMinutes(120));
    expect(await standingInGet(post)).toEqual([standing.id]);
    expect(await standingInGet(post, key.auth)).toEqual([standing.id]);
    expect(await standingInList(post, aroundNow())).toEqual([standing.id]);
  });

  it('shows null for a draft, a person-scheduled and a normally approved destination', async () => {
    const key = await newKey();
    await granted(key);
    const drafted = await create(ownerAuth, draft());
    expect(await standingInGet(drafted)).toEqual([null]);
    expect(await standingInList(drafted, 'unscheduled=true')).toEqual([null]);

    const personal = await scheduled(await create(ownerAuth, draft()));
    expect(await standingInGet(personal)).toEqual([null]);
    expect(await standingInList(personal, aroundNow())).toEqual([null]);

    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: true });
    const asked = await requested(await create(ownerAuth, draft()));
    await decided(await openRequestOf(asked), 'approve', approver.auth);
    const fresh = (await (await call('GET', `posts/${asked.id}`, ownerAuth)).json()) as PostDto;
    const approvedPost = await scheduled(fresh);
    expect(await standingInGet(approvedPost)).toEqual([null]);
    expect(await standingInList(approvedPost, aroundNow())).toEqual([null]);
  });

  it('shows null once a person reschedules a key-scheduled destination', async () => {
    const key = await newKey();
    await granted(key);
    const post = await keyPost(key);
    const done = await scheduleAt(post, key, inMinutes(120));
    const moved = await call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
      expectedVersion: done.version,
      scheduleLocal: inMinutes(180),
      scheduleTz: TZ,
    });
    expect(moved.status).toBe(200);
    const read = await call('GET', `posts/${post.id}`, ownerAuth);
    const { destinations } = (await read.json()) as PostDto;
    expect(destinations[0]).toMatchObject({ state: 'draft', stateReason: 'approval_voided' });
    expect(await standingInGet(post)).toEqual([null]);
    expect(await standingInList(post, 'unscheduled=true')).toEqual([null]);
  });
});

describe('standingApprovalId in needs-action', () => {
  it('keeps the standing approval on a destination blocked by its revoke', async () => {
    const key = await newKey();
    const standing = await granted(key);
    const post = await keyPost(key);
    const done = await scheduleAt(post, key, inMinutes(120));
    await markLive(post);
    const revoked = await call('POST', `standing-approvals/${standing.id}/revoke`, ownerAuth);
    expect(revoked.status).toBe(204);
    const response = await call('GET', 'needs-action', ownerAuth);
    expect(response.status).toBe(200);
    const { items } = (await response.json()) as NeedsActionResponse;
    const item = items.find((i) => i.destinationId === done.destinations[0]?.id);
    expect(item).toMatchObject({ state: 'blocked', standingApprovalId: standing.id });
    expect(await standingInGet(post)).toEqual([standing.id]);
  });
});

describe('frozenAt on post reads', () => {
  it('is null for a draft and the time of the schedule call once scheduled', async () => {
    const drafted = await create(ownerAuth, draft());
    const before = Temporal.Now.instant();
    const post = await scheduled(await create(ownerAuth, draft()));
    const after = Temporal.Now.instant();
    const frozen = async (p: PostDto) => {
      const response = await call('GET', `posts/${p.id}`, ownerAuth);
      const body = (await response.json()) as { destinations: { frozenAt: string | null }[] };
      return body.destinations.map((d) => d.frozenAt);
    };
    expect(await frozen(drafted)).toEqual([null]);
    const [at] = await frozen(post);
    const instant = Temporal.Instant.from(at ?? '');
    expect(Temporal.Instant.compare(instant, before.subtract({ seconds: 1 }))).toBe(1);
    expect(Temporal.Instant.compare(instant, after.add({ seconds: 1 }))).toBe(-1);
  });
});
