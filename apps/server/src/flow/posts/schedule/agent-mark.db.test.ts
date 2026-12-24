import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  act,
  destinationRow,
  internalDestination,
  moveTo,
  ok,
} from '../../../actors/destinations/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  draft,
  errorOf,
  fetched,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  readyMedia,
  requested,
  SYSTEM,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  TZ,
} from '../testing.ts';

let test: TestDatabase;
let approver: Member;
let key: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('approver', true);
  key = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
});

async function rejected(post: PostDto, auth: Auth): Promise<PostDto> {
  await decided(await openRequestOf(await requested(post, {}, auth)), 'reject', approver.auth);
  return await fetched(post);
}

async function rejectedAgentPost(): Promise<PostDto> {
  return await rejected(await create(key, draft()), key);
}

async function patched(post: PostDto, body: object, auth: Auth = ownerAuth): Promise<PostDto> {
  return await ok(
    await call('PATCH', `posts/${post.id}`, auth, { expectedVersion: post.version, ...body }),
  );
}

function asap(post: PostDto): Promise<Response> {
  return scheduleCall(post, { mode: 'asap' });
}

async function expectApprovalNeeded(post: PostDto): Promise<void> {
  const response = await asap(post);
  expect(response.status).toBe(403);
  expect(await errorOf(response)).toMatchObject({ code: 'approval_required' });
}

async function marked(post: PostDto): Promise<boolean> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select('agent_dirty')
      .where('id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
  return row.agent_dirty;
}

function inTwoDays(): string {
  const day = Temporal.Now.plainDateISO(TZ).add({ days: 2 });
  return `${day.toString()}T09:00`;
}

function toAccount(accountId: string, more: object = {}) {
  return { accountId, publishType: 'post', ...more };
}

async function markedByTheMigration(post: PostDto, exempt: boolean): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update posts set agent_dirty = true where id = ${internal(post.id)}`.execute(trx);
    await sql`update post_destinations set agent_mark_exempt = ${exempt}
      where post_id = ${internal(post.id)}`.execute(trx);
  });
}

const PERSONS_CHANGES: readonly (readonly [string, () => object])[] = [
  ['rewrites the text', () => ({ items: [{ doc: doc('Prepísané') }] })],
  [
    'adds an image',
    () => ({ items: [{ doc: doc('Ahoj'), media: [{ mediaId: readyMedia, altText: 'Foto' }] }] }),
  ],
  [
    'changes a setting',
    () => ({ destinations: [toAccount(accountA, { settings: { link: 'https://example.com' } })] }),
  ],
  ['swaps the channel', () => ({ destinations: [toAccount(accountB)] })],
  ['adds a channel', () => ({ destinations: [toAccount(accountA), toAccount(accountB)] })],
  [
    'points the channel at a text of its own',
    () => ({
      variants: [{ items: [{ doc: doc('Vlastný text') }] }],
      destinations: [toAccount(accountA, { variant: 0 })],
    }),
  ],
];

describe('a rejected agent post still needs an approval (ADR-0100)', () => {
  it.each(PERSONS_CHANGES)('after a person %s', async (_name, change) => {
    await expectApprovalNeeded(await patched(await rejectedAgentPost(), change()));
  });

  it('after a person duplicates it', async () => {
    const post = await rejectedAgentPost();
    const response = await call('POST', `posts/${post.id}/duplicate`, ownerAuth, {});
    expect(response.status).toBe(201);
    await expectApprovalNeeded((await response.json()) as PostDto);
  });
});

it('marks a person’s post when a key makes it publish by itself', async () => {
  const destinations = [toAccount(accountA, { deliveryMode: 'reminder' })];
  const post = await create(ownerAuth, { ...draft(), destinations });
  const changed = await patched(post, { destinations: [toAccount(accountA)] }, key);
  expect(await marked(changed)).toBe(true);
  await expectApprovalNeeded(await rejected(changed, key));
});

it('marks a person’s post when a key removes a channel that has a text of its own', async () => {
  const post = await create(ownerAuth, {
    ...draft(),
    variants: [{ items: [{ doc: doc('Vlastný text') }] }],
    destinations: [toAccount(accountA), toAccount(accountB, { variant: 0 })],
  });
  const change = { variants: [], destinations: [toAccount(accountA)] };
  expect(await marked(await patched(post, change, key))).toBe(true);
});

describe('a key that writes nothing', () => {
  it('leaves a person’s post unmarked when it removes a channel', async () => {
    const destinations = [toAccount(accountA), toAccount(accountB)];
    const post = await create(ownerAuth, { ...draft(), destinations });
    expect(await marked(await patched(post, { destinations: [toAccount(accountA)] }, key))).toBe(
      false,
    );
  });

  it('leaves a person’s post unmarked when it asks for an approval', async () => {
    const post = await rejected(await create(ownerAuth, draft()), key);
    expect(await marked(post)).toBe(false);
    expect((await asap(post)).status).toBe(200);
  });

  it('leaves a person’s post unmarked when it schedules an approved one', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    await decided(await openRequestOf(post), 'approve', approver.auth);
    expect((await scheduleCall(await fetched(post), { mode: 'asap' }, key)).status).toBe(200);
    expect(await marked(post)).toBe(false);
  });
});

describe('an agent post approved for a fixed time', () => {
  it.each(['failed', 'blocked', 'unconfirmed'] as const)(
    'can’t be sent again at another time once it is %s',
    async (state) => {
      const slot = { scheduleLocal: inTwoDays(), scheduleTz: TZ };
      const post = await requested(await create(key, draft()), { schedule: slot }, key);
      await decided(await openRequestOf(post), 'approve', approver.auth);
      const approved = await fetched(post);
      expect((await scheduleCall(approved, { mode: 'instant', ...slot })).status).toBe(200);
      const destinationId = await internalDestination(approved);
      await moveTo(destinationId, state);
      const { version } = await destinationRow(destinationId);
      const target = { post, destinationId, publicId: approved.destinations[0]?.id ?? '', version };
      const response = await act(target, 'send-again', {
        mode: 'asap',
        acknowledgeDuplicate: true,
      });
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatchObject({ code: 'approval_required' });
    },
  );
});

it('needs an approval when a channel scheduled before the mark became lasting is moved', async () => {
  const slot = { scheduleLocal: inTwoDays(), scheduleTz: TZ };
  const created = await create(ownerAuth, draft());
  const response = await scheduleCall(created, { mode: 'instant', ...slot });
  const post = (await response.json()) as PostDto;
  await markedByTheMigration(post, true);
  const move = { ...slot, scheduleLocal: slot.scheduleLocal.replace('T09', 'T10') };
  const moved = await call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
    expectedVersion: (await fetched(post)).version,
    ...move,
  });
  expect(moved.status).toBe(403);
  expect(await errorOf(moved)).toMatchObject({ code: 'approval_required' });
});

describe('a channel that had failed before the mark became lasting', () => {
  async function failedBeforeTheMigration(exempt: boolean) {
    const post = await scheduled(await create(ownerAuth, draft()));
    const destinationId = await internalDestination(post);
    await moveTo(destinationId, 'failed');
    await markedByTheMigration(post, exempt);
    const { version } = await destinationRow(destinationId);
    const publicId = post.destinations[0]?.id ?? '';
    return { post, destinationId, publicId, version };
  }

  it('can be sent again unchanged', async () => {
    const target = await failedBeforeTheMigration(true);
    expect((await act(target, 'send-again', { mode: 'asap' })).status).toBe(200);
  });

  it('needs an approval once its content changed', async () => {
    const target = await failedBeforeTheMigration(true);
    await owner.withActor(SYSTEM, (trx) =>
      sql`update variant_items set doc = ${JSON.stringify(doc('Iné'))}::jsonb
        where post_id = ${internal(target.post.id)}`.execute(trx),
    );
    expect((await act(target, 'send-again', { mode: 'asap' })).status).toBe(403);
  });

  it('needs an approval once it went back to draft', async () => {
    const { post, destinationId } = await failedBeforeTheMigration(true);
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set state = 'draft', state_reason = 'approval_voided', version = version + 1
        where id = ${destinationId}`.execute(trx),
    );
    await expectApprovalNeeded(await fetched(post));
  });

  it('needs an approval when it was not on its way at the migration', async () => {
    const target = await failedBeforeTheMigration(false);
    expect((await act(target, 'send-again', { mode: 'asap' })).status).toBe(403);
  });
});
