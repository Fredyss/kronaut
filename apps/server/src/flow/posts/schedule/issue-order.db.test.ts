import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { FAKE_TEXT_MAX } from '../../../steps/publish/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  accountB,
  call,
  create,
  doc,
  errorOf,
  fake,
  inMinutes,
  owner,
  ownerAuth,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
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

async function connectFirst(accountId: string): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    for (const id of [accountA, accountB]) {
      await trx
        .updateTable('social_accounts')
        .set({ created_at: new Date(id === accountId ? '2026-01-01' : '2026-02-01') })
        .where('id', '=', decodePublicId('socialAccount', id) as string)
        .execute();
    }
  });
}

it.each<[string, Parameters<typeof setPolicy>[0]]>([
  ['schedules', { mode: 'none' }],
  ['asks for approval', { mode: 'required', allow_self_approval: true }],
])('counts them as the row lists them when an import %s', async (_, policy) => {
  await setPolicy(policy);
  const media = fake.manifest.postTypes[0]?.media;
  if (media === undefined) throw new Error('the fake provider has no post type');
  fake.configureChain({ thread: { maxItems: 1, media } });
  const items = [{ doc: doc('post') }, { doc: doc('reply'), role: 'thread', delayMinutes: 5 }];
  const schedule = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  const a = { accountId: accountA, publishType: 'post', deliveryMode: 'reminder' };
  const b = { accountId: accountB, publishType: 'post' };
  for (const first of [accountA, accountB]) {
    await connectFirst(first);
    for (const [destinations, index] of [
      [[a, b], 0],
      [[b, a], 1],
    ] as const) {
      const body = { rows: [{ items, destinations, schedule }] };
      const answer = await call('POST', 'post-imports/checks', ownerAuth, body);
      expect((await errorOf(answer)).details).toEqual([
        { path: `body.rows.0.destinations.${index}`, code: 'delay_needs_automatic' },
      ]);
    }
  }
});

it('counts the destinations of a refusal as the post lists them', async () => {
  const post = await create(ownerAuth, {
    items: [{ doc: doc('short') }],
    variants: [{ items: [{ doc: doc('x'.repeat(FAKE_TEXT_MAX + 1)) }] }],
    destinations: [
      { accountId: accountA, publishType: 'post' },
      { accountId: accountB, publishType: 'post', variant: 0 },
    ],
  });
  for (const [first, details] of [
    [accountA, [{ path: 'destinations.1', code: 'text_too_long' }]],
    [accountB, [{ path: 'destinations.0', code: 'text_too_long' }]],
  ] as const) {
    await connectFirst(first);
    const answer = await call('GET', `posts/${post.id}`, ownerAuth);
    const read = (await answer.json()) as PostDto;
    expect(read.destinations[0]?.accountId).toBe(first);
    expect(await errorOf(await scheduleCall(post, { mode: 'asap' }))).toMatchObject({ details });
    const check = await call('GET', `posts/${post.id}/preflight`, ownerAuth);
    expect(await check.json()).toMatchObject({
      issues: details,
      destinations: read.destinations.map(({ id }) => ({ id })),
    });
  }
});
