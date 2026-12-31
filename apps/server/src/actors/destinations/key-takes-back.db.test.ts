import { readFileSync } from 'node:fs';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  draft,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { insertSend } from '../../records/sends/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
import { act, type InState, internalDestination, type Needed, ok, postIn } from './testing.ts';

let test: TestDatabase;
let key: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  key = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:schedule', 'posts:cancel'],
  });
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const slot = () => ({ scheduleLocal: inMinutes(120), scheduleTz: TZ });
const oneFor = (accountId: string) => [{ accountId, publishType: 'post' }];

// What a request does that could take a destination back, and the body for it.
const TAKES_BACK = {
  'posts.cancel': [() => ({})],
  'posts.unschedule': [() => ({})],
  'posts.reschedule': [slot],
  'posts.schedule': [() => ({ mode: 'instant', ...slot() })],
  'posts.delete': [() => ({})],
  'posts.update': [
    () => ({ destinations: [] }),
    () => ({ destinations: oneFor(accountB) }),
    () => ({ items: [{ doc: doc('Iný text') }] }),
  ],
  'destinations.cancel': [() => ({})],
  'destinations.return_to_draft': [() => ({})],
  'destinations.send_again': [() => ({ mode: 'instant', ...slot() })],
} as const satisfies Record<string, readonly (() => object)[]>;

// These leave every destination where it is. A copy is a post of its own, with its own approval and place under a cap.
const LEAVES_IT = [
  'approvals.withdraw',
  'comments.create',
  'evergreen.mark',
  'evergreen.unmark',
  'posts.duplicate',
  'posts.request_approval',
  'posts.tags_replace',
  'series.resume',
  'series.stop',
];

type RouteId = keyof typeof TAKES_BACK;

interface Operation {
  readonly operationId: string;
  readonly 'x-kronaut-auth': readonly string[];
}

const { paths } = JSON.parse(
  readFileSync(new URL('../../../../../packages/contract/openapi.json', import.meta.url), 'utf8'),
) as { paths: Record<string, Record<string, Operation>> };

const writes = Object.entries(paths).flatMap(([path, operations]) =>
  Object.entries(operations)
    .filter(([method, { 'x-kronaut-auth': auth }]) => method !== 'get' && auth.includes('grant'))
    .map(([method, { operationId }]) => ({ path, method: method.toUpperCase(), operationId })),
);

it('knows every request of a key that names a post, a series or an approval', () => {
  const named = writes
    .filter(({ path }) => /\{(postId|destinationId|seriesId|requestId)\}/.test(path))
    .map(({ operationId }) => operationId);
  expect(named.toSorted()).toEqual([...Object.keys(TAKES_BACK), ...LEAVES_IT].toSorted());
});

const STATES = {
  scheduled: ['scheduled'],
  retry_wait: ['chain_next'],
  verifying: ['verifying'],
  failed: ['failed'],
  blocked: ['blocked'],
  unconfirmed: ['unconfirmed'],
  awaiting_manual: ['awaiting_manual'],
  draft: ['scheduled', 'unschedule'],
  canceled: ['scheduled', 'cancel'],
} as const satisfies Record<string, readonly [Needed, string?]>;

const UNPROVEN = { kind: 'transient', unproven: true };

async function rowsOf({ post }: Pick<InState, 'post'>) {
  const { rows } = await owner.withActor(SYSTEM, (trx) =>
    sql<{ id: string; state: string; deleted: boolean; version: number; post_version: number }>`
      select d.id, d.state, d.version, p.version as post_version, p.deleted_at is not null as deleted
        from posts p join post_destinations d on d.workspace_id = p.workspace_id and d.post_id = p.id
       where p.id = ${internal(post.id)}`.execute(trx),
  );
  return rows;
}

async function inState(state: keyof typeof STATES, doubted: boolean): Promise<InState> {
  const [first, byPerson] = STATES[state] as readonly [Needed, string?];
  const target = await postIn(first);
  if (doubted) {
    await owner.withActor(SYSTEM, (trx) =>
      insertSend(trx, target.destinationId, { state: 'open', refusal: UNPROVEN }),
    );
  }
  if (byPerson !== undefined) {
    const path = `posts/${target.post.id}/${byPerson}`;
    await ok(await call('POST', path, ownerAuth, { expectedVersion: target.post.version }));
  }
  return target;
}

async function request(id: RouteId, body: object, target: InState, auth: Auth) {
  const route = writes.find(({ operationId }) => operationId === id);
  if (route === undefined) throw new Error(`no route ${id}`);
  const [row] = await rowsOf(target);
  const path = route.path
    .replace('/v1/workspaces/{workspaceId}/', '')
    .replace('{postId}', target.post.id)
    .replace('{destinationId}', target.publicId);
  const expectedVersion = path.includes('/destinations/') ? row?.version : row?.post_version;
  return await call(route.method as 'POST', path, auth, { expectedVersion, ...body });
}

const CASES = Object.entries(TAKES_BACK).flatMap(([id, bodies]) =>
  bodies.map((body, index) => [`${id} ${index}`, id as RouteId, body] as const),
);

describe.each(Object.keys(STATES) as (keyof typeof STATES)[])('from %s, a key', (state) => {
  it.each(CASES)('takes nothing back that may be live with %s', async (_, id, body) => {
    const target = await inState(state, true);
    const response = await request(id, body(), target, key);
    const stops = state === 'verifying' && id === 'posts.cancel';
    const edits = id === 'posts.update' && (state === 'draft' || state === 'canceled');
    expect(response.ok).toBe(stops || (edits && 'items' in body()));
    const after = await rowsOf(target);
    expect(after.map((row) => [row.id, row.state, row.deleted])).toEqual([
      [target.destinationId, state, false],
    ]);
  });
});

// The same requests go through once nothing is in doubt, or when a person sends them.
const GOES_THROUGH: readonly (readonly [RouteId, keyof typeof STATES, number])[] = [
  ['posts.cancel', 'retry_wait', 0],
  ['posts.unschedule', 'retry_wait', 0],
  ['posts.unschedule', 'scheduled', 0],
  ['posts.delete', 'draft', 0],
  ['posts.update', 'draft', 0],
  ['posts.update', 'canceled', 1],
  ['posts.cancel', 'blocked', 0],
];

describe.each(GOES_THROUGH)('%s from %s', (id, state, index) => {
  const body = TAKES_BACK[id][index] as () => object;

  it('is open to a key when nothing is in doubt', async () => {
    expect((await request(id, body(), await inState(state, false), key)).ok).toBe(true);
  });

  it('is refused to a key and open to a person when a part may be live', async () => {
    const target = await inState(state, true);
    expect([403, 409]).toContain((await request(id, body(), target, key)).status);
    expect((await request(id, body(), target, ownerAuth)).ok).toBe(true);
  });
});

// Another key's move ends the cover, which takes the post back to draft.
it('a key moves no post in doubt that a standing approval of another key covers', async () => {
  const auth = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
  const { rows } = await owner.withActor(SYSTEM, (trx) =>
    sql<{
      id: string;
    }>`select id from access_grants order by created_at desc, id desc limit 1`.execute(trx),
  );
  const granted = await call('POST', 'standing-approvals', ownerAuth, {
    grantId: encodePublicId('grant', rows[0]?.id as string),
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant().add({ hours: 48 }).toString(),
    dailyCap: 1,
  });
  expect(granted.status).toBe(201);
  const post = await ok(
    await scheduleCall(await create(auth, draft()), { mode: 'instant', ...slot() }, auth),
  );
  const destinationId = await internalDestination(post);
  await owner.withActor(SYSTEM, (trx) => insertSend(trx, destinationId, { state: 'open' }));
  const target = { post, destinationId, publicId: post.destinations[0]?.id ?? '', version: 0 };
  const before = await rowsOf(target);
  expect((await request('posts.reschedule', slot(), target, key)).status).toBe(403);
  expect(await rowsOf(target)).toEqual(before);
});

describe('what a person or a live part has settled', () => {
  const remove = (target: InState) => request('posts.delete', {}, target, key);

  it('lets a key delete a post that a person marked published', async () => {
    const target = await inState('unconfirmed', true);
    expect((await remove(target)).status).toBe(403);
    await ok(await act(target, 'mark-published'));
    expect((await remove(target)).status).toBe(204);
  });

  it('lets a key delete a canceled post whose main part is live', async () => {
    const target = await inState('canceled', true);
    expect((await remove(target)).status).toBe(403);
    await owner.withActor(SYSTEM, (trx) =>
      sql`insert into destination_items (workspace_id, destination_id, position, role, state, send_started_at, remote_id)
          select workspace_id, id, 0, 'main', 'confirmed', now(), 'r-0' from post_destinations
           where id = ${target.destinationId}`.execute(trx),
    );
    expect((await remove(target)).status).toBe(204);
  });

  it('keeps asking once a key edits a canceled post back into a draft', async () => {
    const target = await inState('canceled', true);
    const body = { destinations: oneFor(accountA) };
    expect((await request('posts.update', body, target, key)).status).toBe(200);
    expect((await rowsOf(target)).map((row) => row.state)).toEqual(['draft']);
    const again = await request('posts.schedule', { mode: 'instant', ...slot() }, target, key);
    expect(again.status).toBe(422);
  });
});
