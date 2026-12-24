// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { keysAcrossLostAnswer, writeContract } from '../../base/api/testing.tsx';
import { groupsKey } from '../../records/groups/queries.ts';
import { useCreateSavedText, useSavedTextWrites } from './writes.ts';

afterEach(cleanup);

it('resends a new saved text under the same key after a lost answer', async () => {
  const text = { name: 'Sign-off', doc: { type: 'doc', content: [] } };
  const keys = await keysAcrossLostAnswer(() => useCreateSavedText('ws_1', () => undefined), text);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

writeContract(() => useCreateSavedText('ws_1', () => undefined).mutateAsync, {
  kind: 'create',
  input: { name: 'Sign-off', doc: { type: 'doc', content: [] } },
});
writeContract(() => useSavedTextWrites('ws_1', 'st_1', () => undefined).update.mutateAsync, {
  kind: 'replace',
  input: { name: 'Sign-off', doc: { type: 'doc', content: [] } },
});
writeContract(() => useSavedTextWrites('ws_1', 'st_1', () => undefined).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});

it('refreshes the groups after a delete, since one may start with the text', async () => {
  const queries = new QueryClient();
  queries.setQueryData(groupsKey('ws_1'), []);
  const fetch = async () => new Response(null, { status: 204 });
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queries}>
      <ApiClientContext.Provider value={client}>{children}</ApiClientContext.Provider>
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useSavedTextWrites('ws_1', 'st_1', () => undefined), {
    wrapper,
  });
  await result.current.remove.mutateAsync();
  expect(queries.getQueryState(groupsKey('ws_1'))?.isInvalidated).toBe(true);
});
