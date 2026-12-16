// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import {
  keysAcrossLostAnswer,
  ok,
  tenMinutesPass,
  writeContract,
} from '../../base/api/testing.tsx';
import { useCreateTag } from './picker.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('resends a new tag under the same key after a lost answer', async () => {
  const keys = await keysAcrossLostAnswer(() => useCreateTag('ws_1'), 'Launch');
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it('creates the same tag under a new key ten minutes after a lost answer', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const keys = await keysAcrossLostAnswer(() => useCreateTag('ws_1'), 'Launch', ok, tenMinutesPass);
  expect(keys[1]).not.toBe(keys[0]);
});

it('takes the tag a late retry is refused for, since a lost create made it', async () => {
  const launch = { id: 'tag_1', name: 'Launch', color: 'teal', postCount: 0 };
  let made = false;
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (request.method === 'GET') return Response.json({ items: made ? [launch] : [] });
    if (made) {
      return Response.json({ error: { code: 'tag_exists', message: '' } }, { status: 409 });
    }
    made = true;
    throw new TypeError('network down');
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(() => useCreateTag('ws_1'), { wrapper });
  await result.current.mutateAsync('launch').catch(() => undefined);
  await expect(result.current.mutateAsync('launch')).resolves.toEqual(launch);
});

it('keeps the tag_exists refusal when the tag list cannot be read', async () => {
  let posts = 0;
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (request.method === 'GET') throw new TypeError('network down');
    posts += 1;
    return Response.json({ error: { code: 'tag_exists', message: '' } }, { status: 409 });
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(() => useCreateTag('ws_1'), { wrapper });
  await expect(result.current.mutateAsync('Launch')).rejects.toMatchObject({ code: 'tag_exists' });
  expect(posts).toBe(1);
});

writeContract(() => useCreateTag('ws_1').mutateAsync, {
  kind: 'repeatable-create',
  input: 'Launch',
});
