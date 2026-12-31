// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { DisplayNameForm } from './display-name-form.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('stays quiet on a 401, which signs the user out', async () => {
  let sent = 0;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () => {
      sent += 1;
      return Response.json({ error: { code: 'unauthenticated', message: '' } }, { status: 401 });
    },
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  // As while something holds the page: the account stays, although the session is over.
  queryClient.setQueryData(ME_KEY, { user: { id: 'usr_1' } });
  render(
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>
        <DisplayNameForm id="name" userId="usr_1" stored={null} />
      </QueryClientProvider>
    </ApiClientContext.Provider>,
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Grace' } });
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() => expect(sent).toBe(1));
  await waitFor(() => expect(screen.getByRole('button').hasAttribute('disabled')).toBe(false));
  expect(toast).not.toHaveBeenCalled();
});
