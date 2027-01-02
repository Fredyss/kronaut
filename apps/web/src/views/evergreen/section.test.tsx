// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { keysOver, lost, ok, refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useToggle } from './section.tsx';

afterEach(cleanup);

writeContract(() => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync, {
  kind: 'replace',
  input: true,
});

for (const records of ['media', 'posts']) {
  refreshContract(() => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync, true, [
    records,
    'ws_1',
  ]);
}

it('marks again under a new key after a lost mark and an unmark', async () => {
  const keys = await keysOver(
    () => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync,
    [
      [true, lost],
      [false, ok],
      [true, ok],
    ],
  );
  expect(new Set(keys).size).toBe(3);
});

it.each([
  [
    'media_cleared',
    /^The video of this post was deleted .* add it to any draft .* comes back to this post too\.$/,
  ],
  [
    'media_damaged',
    /damaged or missing\. .* add it to any draft .* comes back to this post too\.$/,
  ],
])('says what to do when the post is refused with %s', async (code, words) => {
  const details = [{ path: 'destinations.0.items.0.media.0', code }];
  const error = { code: 'preflight_failed', message: '', details };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () => Response.json({ error }, { status: 422 }),
  });
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext>
  );
  render(<Toaster dismissLabel="Dismiss" />);
  const { result } = renderHook(() => useToggle({ workspaceId: 'ws_1', postId: 'p1' }), {
    wrapper,
  });
  result.current.mutate(true);
  await screen.findByText(words);
});
