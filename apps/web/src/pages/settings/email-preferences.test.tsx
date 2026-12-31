// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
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

function start() {
  const refused = Promise.withResolvers<Response>();
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch: () => refused.promise });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const signIn = (id: string, switches = LOADED) => {
    queryClient.setQueryData(ME_KEY, { user: { id } });
    queryClient.setQueryData(emailPreferencesKey('ws_1'), switches);
  };
  signIn('usr_1');
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(() => useSaveEmailPreferences('ws_1'), { wrapper });
  const saving = result.current.mutateAsync({ key: 'failures', on: false }).catch(() => undefined);
  const answer = async (status: number, code: string) => {
    refused.resolve(Response.json({ error: { code, message: '' } }, { status }));
    await act(() => saving);
    return queryClient.getQueryData(emailPreferencesKey('ws_1'));
  };
  return { queryClient, signIn, answer };
}

it('stays quiet on a 401, which signs the user out, and flips the toggle back', async () => {
  const { answer } = start();
  expect(await answer(401, 'unauthenticated')).toEqual(LOADED);
  expect(toast).not.toHaveBeenCalled();
});

const OFF = { approvals: false, channels: false, failures: false };

it.each([
  ['after signing out', 'usr_2', true],
  ['in another tab', 'usr_2', false],
  ['as the same person again', 'usr_1', true],
])('leaves the switches of a new sign-in alone: %s', async (_how, id, clears) => {
  const { queryClient, signIn, answer } = start();
  if (clears) queryClient.clear();
  signIn(id, OFF);
  expect(await answer(500, 'internal')).toEqual(OFF);
  expect(toast).not.toHaveBeenCalled();
});
