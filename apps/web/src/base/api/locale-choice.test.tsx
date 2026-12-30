// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useLocaleChoice } from './locale-choice.ts';
import { meQuery } from './me.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('stays quiet on a 401, which signs the user out, and still switches back', async () => {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () =>
      Response.json({ error: { code: 'unauthenticated', message: '' } }, { status: 401 }),
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const me = { user: { id: 'usr_1', displayName: null, email: 'a@b.test', locale: 'en' } };
  queryClient.setQueryData(meQuery(client).queryKey, { ...me, workspaces: [] } as never);
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useLocaleChoice(client, () => undefined), { wrapper });
  act(() => result.current.choose('cs'));
  await waitFor(() => expect(result.current.wanted).toBe('en'));
  expect(toast).not.toHaveBeenCalled();
});
