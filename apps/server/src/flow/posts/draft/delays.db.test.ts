import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { addMember, decided, openRequestOf, setPolicy } from '../../../steps/approvals/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  call,
  create,
  doc,
  errorOf,
  fake,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
} from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

afterEach(async () => {
  fake.configureChain({});
  await setPolicy({ mode: 'none' });
});

function items(...delays: (number | null | undefined)[]) {
  return [
    { doc: doc('main') },
    ...delays.map((delayMinutes, index) => ({
      role: 'thread',
      doc: doc(`part ${index + 1}`),
      ...(delayMinutes === undefined ? {} : { delayMinutes }),
    })),
  ];
}

function body(...delays: (number | null | undefined)[]) {
  return {
    items: items(...delays),
    destinations: [{ accountId: accountA, publishType: 'post' }],
  };
}

function delaysOf(post: PostDto) {
  return post.items.map((item) => item.delayMinutes);
}

async function refused(payload: object) {
  const response = await call('POST', 'posts', ownerAuth, payload);
  expect(response.status).toBe(422);
  return (await errorOf(response)).details;
}

async function edited(post: PostDto, change: object, auth = ownerAuth): Promise<PostDto> {
  const response = await call('PATCH', `posts/${post.id}`, auth, {
    expectedVersion: post.version,
    ...change,
  });
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

describe('setting a delay', () => {
  it('is read back on each part, and null means at once', async () => {
    const post = await create(ownerAuth, body(1, null, undefined, 1439));
    expect(delaysOf(post)).toEqual([null, 1, null, null, 1439]);
  });

  it('is refused on the main post', async () => {
    const main = [{ doc: doc('main'), delayMinutes: 5 }];
    expect(await refused({ items: main })).toEqual([
      { path: 'body.items.0.delayMinutes', code: 'delay_not_allowed' },
    ]);
  });

  it('is refused when the delays of one list add up to more than a day', async () => {
    expect(await refused(body(720, 721))).toEqual([
      { path: 'body.items', code: 'delays_too_long' },
    ]);
    expect(await refused({ items: items(), variants: [{ items: items(1440, 1) }] })).toContainEqual(
      {
        path: 'body.variants.0.items',
        code: 'delays_too_long',
      },
    );
  });

  it.each([0, -1, 1.5, 1441])('is refused as %s minutes', async (delayMinutes) => {
    const response = await call('POST', 'posts', ownerAuth, body(delayMinutes));
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  it('stays on a copy of the post', async () => {
    const post = await create(ownerAuth, body(15));
    const response = await call('POST', `posts/${post.id}/duplicate`, ownerAuth, {});
    expect(response.status).toBe(201);
    expect(delaysOf((await response.json()) as PostDto)).toEqual([null, 15]);
  });
});

describe('what an approval sees and covers', () => {
  async function agentMarked(post: PostDto): Promise<boolean> {
    const row = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('posts')
        .select('agent_dirty')
        .where('id', '=', internal(post.id))
        .executeTakeFirstOrThrow(),
    );
    return row.agent_dirty;
  }

  it('shows the delay in the preflight', async () => {
    const post = await create(ownerAuth, body(15));
    const response = await call('GET', `posts/${post.id}/preflight`, ownerAuth);
    const checked = (await response.json()) as {
      destinations: { items: { delayMinutes: number | null }[] }[];
    };
    expect(checked.destinations[0]?.items.map((item) => item.delayMinutes)).toEqual([null, 15]);
  });

  it('freezes the delay, and leaves a post without one as it was', async () => {
    const frozen = async (...delays: number[]) => {
      const post = await create(ownerAuth, body(...delays));
      expect((await scheduleCall(post, { mode: 'asap' })).status).toBe(200);
      const revision = await owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('post_revisions')
          .select('snapshot')
          .where('post_id', '=', internal(post.id))
          .executeTakeFirstOrThrow(),
      );
      return JSON.stringify(revision.snapshot);
    };
    expect(await frozen(15)).toContain('"delayMinutes":15');
    expect(await frozen()).not.toContain('delayMinutes');
  });

  it('needs a new approval once a delay changes', async () => {
    const approver = await addMember('delay-approver', true);
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const post = await requested(await create(ownerAuth, body(15)));
    await decided(await openRequestOf(post), 'approve', approver.auth);
    const read = await call('GET', `posts/${post.id}`, ownerAuth);
    const changed = await edited((await read.json()) as PostDto, { items: items(16) });
    const response = await scheduleCall(changed, { mode: 'asap' });
    expect(response.status).toBe(403);
    expect((await errorOf(response)).code).toBe('approval_required');
    const back = await edited(changed, { items: items(15) });
    expect((await scheduleCall(back, { mode: 'asap' })).status).toBe(200);
  });

  it('counts as agent content when a key changes it', async () => {
    const post = await create(ownerAuth, body(15));
    expect(await agentMarked(post)).toBe(false);
    const key = await insertGrant({ scopes: ['posts:read', 'posts:draft'] });
    await edited(post, { items: items(20) }, key);
    expect(await agentMarked(post)).toBe(true);
  });
});

describe('a post that a person publishes by hand from a reminder', () => {
  function reminder() {
    return {
      items: items(15),
      destinations: [{ accountId: accountA, publishType: 'post', deliveryMode: 'reminder' }],
    };
  }

  it('is refused with a delay on a part the network takes', async () => {
    const media = fake.manifest.postTypes[0]?.media;
    if (media === undefined) throw new Error('the fake provider has no post type');
    fake.configureChain({ thread: { maxItems: 5, media } });
    const response = await scheduleCall(await create(ownerAuth, reminder()), { mode: 'asap' });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'destinations.0', code: 'delay_needs_automatic' },
    ]);
  });

  it('ignores the delay of a part the network leaves out', async () => {
    const response = await scheduleCall(await create(ownerAuth, reminder()), { mode: 'asap' });
    expect(response.status).toBe(200);
  });
});
