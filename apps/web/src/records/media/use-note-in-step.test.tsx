// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useNoteInStep } from './use-note-in-step.ts';

afterEach(cleanup);

it.each([
  ['reads the media and the posts again when a file with the note is good', true, false, true],
  ['reads them again when a file without the note is damaged', false, true, true],
  ['reads nothing when the server agrees with the note', true, true, false],
  ['reads nothing when the server agrees that there is none', false, false, false],
  ['reads nothing before the server has said something', true, null, false],
  ['reads nothing before the page has read the file', null, true, false],
])('%s', (_, shown, said, reads) => {
  const queryClient = new QueryClient();
  const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { rerender } = renderHook(() => useNoteInStep('ws_1', { shown, said }), { wrapper });
  rerender();
  const both = [[{ queryKey: ['media', 'ws_1'] }], [{ queryKey: ['posts', 'ws_1'] }]];
  expect(refreshed.mock.calls).toEqual(reads ? both : []);
});
