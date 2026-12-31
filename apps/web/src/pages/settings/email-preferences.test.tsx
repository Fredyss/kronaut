// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { writeContract } from '../../base/api/testing.tsx';
import { emailPreferencesKey, useSaveEmailPreferences } from './email-preferences.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const LOADED = { approvals: true, channels: true, failures: true };

writeContract(
  () => {
    const queryClient = useQueryClient();
    if (queryClient.getQueryData(emailPreferencesKey('ws_1')) === undefined) {
      queryClient.setQueryData(emailPreferencesKey('ws_1'), LOADED);
    }
    return useSaveEmailPreferences('ws_1').mutateAsync;
  },
  {
    kind: 'replace',
    input: { key: 'failures', on: false },
    success: () => Response.json({ email: { approvals: true, channels: true, failures: false } }),
  },
);

it('stays quiet on a 401, which signs the user out, and flips the toggle back', async () => {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () =>
      Response.json({ error: { code: 'unauthenticated', message: '' } }, { status: 401 }),
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(emailPreferencesKey('ws_1'), LOADED);
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(() => useSaveEmailPreferences('ws_1'), { wrapper });
  await act(() =>
    result.current.mutateAsync({ key: 'failures', on: false }).catch(() => undefined),
  );
  expect(queryClient.getQueryData(emailPreferencesKey('ws_1'))).toEqual(LOADED);
  expect(toast).not.toHaveBeenCalled();
});
