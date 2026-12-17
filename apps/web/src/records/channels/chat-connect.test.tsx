// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { ChatConnectForm, useConnectChat } from './chat-connect.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(cleanup);

it('connects the same chat again under a new key after a success', async () => {
  const keys: string[] = [];
  const fetch = async (raw: Request | URL | string) => {
    keys.push((raw as Request).headers.get('Idempotency-Key') ?? '');
    return Response.json({ id: 'ch_1' }, { status: 201 });
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <ChatConnectForm workspaceId="ws_1" provider="telegram" onConnected={() => undefined} />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const input = screen.getByRole('textbox');
  const send = async (count: number) => {
    fireEvent.change(input, { target: { value: '@news' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    await vi.waitFor(() => expect(keys).toHaveLength(count));
    await vi.waitFor(() => expect(screen.getByRole('button')).toHaveProperty('disabled', false));
  };
  await send(1);
  await send(2);
  expect(keys[1]).not.toBe(keys[0]);
});

const connect = { workspaceId: 'ws_1', provider: 'telegram', onConnected: () => undefined };
writeContract(() => useConnectChat(connect).mutateAsync, { kind: 'create', input: '@news' });

refreshContract(() => useConnectChat(connect).mutateAsync, '@news', ['channels', 'ws_1']);
