// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { writeContract } from '../../base/api/testing.tsx';
import type { Post } from '../../records/posts/queries.ts';
import { PostTags, useSavePostTags } from './picker.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const LAUNCH = { id: 'tag_1', name: 'Launch', color: 'teal', postCount: 1 } as const;

it('sends the same tags under a new key ten minutes after a lost answer', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const keys: string[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (request.method === 'GET') return Response.json({ items: [LAUNCH] });
    keys.push(request.headers.get('Idempotency-Key') ?? '');
    throw new TypeError('network down');
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const post = { id: 'post_1', tags: [LAUNCH] } as unknown as Post;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <PostTags workspaceId="ws_1" post={post} editable />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const remove = async (time: string) => {
    vi.setSystemTime(new Date(`2026-12-16T${time}Z`));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove tag Launch' }));
    await vi.waitFor(() => expect(keys.length).toBeGreaterThan(0));
  };
  await remove('10:00:00');
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Remove tag Launch' })).toBeTruthy(),
  );
  const count = keys.length;
  await remove('10:11:00');
  await vi.waitFor(() => expect(keys.length).toBe(count + 1));
  expect(keys.at(-1)).not.toBe(keys[0]);
});

const post = { id: 'post_1', tags: [LAUNCH] } as unknown as Post;
writeContract(() => useSavePostTags('ws_1', post).mutateAsync, {
  kind: 'replace',
  input: [LAUNCH],
});
