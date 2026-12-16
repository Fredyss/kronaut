import { createApiClient } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { duplicatePost } from './duplicate.ts';

function run(answers: (() => Response)[]) {
  const keys: (string | null)[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      keys.push((input as Request).headers.get('idempotency-key'));
      const answer = answers.shift();
      if (answer === undefined) throw new TypeError('network down');
      return answer();
    },
  });
  const write = {
    client,
    queryClient: new QueryClient(),
    workspaceId: 'ws_1',
    open: async () => undefined,
  };
  return { keys, duplicate: (postId: string) => duplicatePost({ ...write, postId }) };
}

afterEach(() => vi.useRealTimers());

const copy = () => Response.json({ id: 'post_2' }, { status: 201 });

it('resends a duplicate under the same key after a lost answer', async () => {
  const { keys, duplicate } = run([]);
  await duplicate('post_lost');
  await duplicate('post_lost');
  expect(keys[1]).toBe(keys[0]);
});

it('makes a second copy on purpose under a new key', async () => {
  const { keys, duplicate } = run([copy, copy]);
  await duplicate('post_kept');
  await duplicate('post_kept');
  expect(keys[1]).not.toBe(keys[0]);
});

it('joins a second click while the copy is in flight', async () => {
  const { keys, duplicate } = run([copy]);
  await Promise.all([duplicate('post_twice'), duplicate('post_twice')]);
  expect(keys).toHaveLength(1);
});

it('makes a new copy once the retry window after a lost answer has passed', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-16T10:00:00Z'));
  const { keys, duplicate } = run([]);
  await duplicate('post_later');
  vi.setSystemTime(new Date('2026-12-16T10:11:00Z'));
  await duplicate('post_later');
  expect(keys[1]).not.toBe(keys[0]);
});
