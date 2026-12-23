// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useApiClient } from '../../base/api/client.ts';
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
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
  const duplicate = (postId: string, open = write.open) =>
    duplicatePost({ ...write, postId, open });
  return { keys, duplicate };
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

it('opens a joined copy once, the way the last click asked', async () => {
  const { duplicate } = run([copy]);
  const opened: string[] = [];
  const as = (name: string) => async () => void opened.push(name);
  await Promise.all([duplicate('post_two', as('first')), duplicate('post_two', as('second'))]);
  expect(opened).toEqual(['second']);
});

it('replays within ten minutes of the last attempt and makes a new copy after', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const { keys, duplicate } = run([]);
  const at = async (time: string) => {
    vi.setSystemTime(new Date(`2026-12-16T${time}Z`));
    await duplicate('post_later');
  };
  await at('10:00:00');
  await at('10:09:00');
  await at('10:18:00');
  await at('10:29:00');
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).toBe(keys[0]);
  expect(keys[3]).not.toBe(keys[0]);
});

it('measures the window from the key the retry replays', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const refused = () =>
    Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 });
  const { keys, duplicate } = run([refused]);
  const at = async (time: string) => {
    vi.setSystemTime(new Date(`2026-12-16T${time}Z`));
    await duplicate('post_refused');
  };
  await at('10:00:00');
  await at('10:08:00');
  await at('10:10:30');
  expect(keys[1]).not.toBe(keys[0]);
  expect(keys[2]).toBe(keys[1]);
});

let contractPosts = 0;

function useDuplicate() {
  const [postId] = useState(() => `post_contract_${++contractPosts}`);
  const write = { client: useApiClient(), queryClient: useQueryClient(), workspaceId: 'ws_1' };
  return () => duplicatePost({ ...write, postId, open: async () => undefined });
}

writeContract(useDuplicate, { kind: 'copy', input: undefined, success: copy });

refreshContract(useDuplicate, undefined, ['posts', 'ws_1']);
