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
import {
  type EmailPreferences,
  emailPreferencesKey,
  type PreferencesOf,
  useSaveEmailPreferences,
} from './email-preferences.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const ADA = { workspaceId: 'ws_1', userId: 'usr_1' };
const BOB = { workspaceId: 'ws_1', userId: 'usr_2' };
const LOADED = { approvals: true, channels: true, failures: true };

writeContract(
  () => {
    const queryClient = useQueryClient();
    if (queryClient.getQueryData(emailPreferencesKey(ADA)) === undefined) {
      queryClient.setQueryData(ME_KEY, { user: { id: ADA.userId } });
      queryClient.setQueryData(emailPreferencesKey(ADA), LOADED);
    }
    return useSaveEmailPreferences(ADA).mutateAsync;
  },
  {
    kind: 'replace',
    input: { key: 'failures', on: false },
    success: () => Response.json({ email: { approvals: true, channels: true, failures: false } }),
  },
);

function start() {
  const refused = Promise.withResolvers<Response>();
  const sent: unknown[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      sent.push(await (input as Request).json());
      return refused.promise;
    },
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const signIn = (whose: PreferencesOf, switches = LOADED) => {
    queryClient.setQueryData(ME_KEY, { user: { id: whose.userId } });
    queryClient.setQueryData(emailPreferencesKey(whose), switches);
  };
  signIn(ADA);
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result, rerender } = renderHook((whose) => useSaveEmailPreferences(whose), {
    wrapper,
    initialProps: ADA,
  });
  const save = (key: keyof EmailPreferences) =>
    result.current.mutateAsync({ key, on: false }).catch(() => undefined);
  const saving = [save('failures')];
  const switches = (whose = ADA) => queryClient.getQueryData(emailPreferencesKey(whose));
  const answer = async (status: number, code: string) => {
    refused.resolve(Response.json({ error: { code, message: '' } }, { status }));
    await act(() => Promise.all(saving));
  };
  return { queryClient, rerender, sent, signIn, switches, answer, save, saving };
}

it('stays quiet on a 401, which signs the user out, and flips the toggle back', async () => {
  const { switches, answer } = start();
  await answer(401, 'unauthenticated');
  expect(switches()).toEqual(LOADED);
  expect(toast).not.toHaveBeenCalled();
});

const OFF = { approvals: false, channels: false, failures: false };

it.each([
  ['after signing out', BOB, true],
  ['in another tab', BOB, false],
  ['as the same person again', ADA, true],
])('leaves the switches of a new sign-in alone: %s', async (_how, whose, clears) => {
  const { queryClient, rerender, signIn, switches, answer } = start();
  if (clears) queryClient.clear();
  signIn(whose, OFF);
  rerender(whose);
  await answer(500, 'internal');
  expect(switches(whose)).toEqual(OFF);
  expect(toast).not.toHaveBeenCalled();
});

it('turns the switch back for its own person when another tab has signed in as another', async () => {
  const { rerender, signIn, switches, answer } = start();
  signIn(BOB, OFF);
  rerender(BOB);
  await answer(500, 'internal');
  expect(switches(ADA)).toEqual(LOADED);
});

it('does not send the waiting switches of one person as another', async () => {
  const { sent, signIn, switches, answer, save, saving } = start();
  saving.push(save('channels'));
  await vi.waitFor(() => expect(sent).toHaveLength(1));
  signIn(BOB);
  await answer(500, 'internal');
  expect(sent).toHaveLength(1);
  expect(switches(ADA)).toEqual(LOADED);
});
