import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { FAKE_TEXT_MAX } from '../../../steps/publish/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  accountB,
  call,
  create,
  doc,
  errorOf,
  owner,
  ownerAuth,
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
