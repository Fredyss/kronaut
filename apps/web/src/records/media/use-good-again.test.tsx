// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useGoodAgain } from './use-good-again.ts';

afterEach(cleanup);

it.each([
  ['a file with the note worked', true, true, ['media', 'posts']],
  ['a file with the note did not work', true, false, []],
  ['a file without the note worked', false, true, []],
])('reads the media and the posts again only when %s', (_, damaged, worked, expected) => {
  const queryClient = new QueryClient();
  const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { rerender } = renderHook(() => useGoodAgain('ws_1', { damaged, worked }), { wrapper });
  rerender();
  const read = expected.map((records) => [{ queryKey: [records, 'ws_1'] }]);
  expect(refreshed.mock.calls).toEqual(read);
});
