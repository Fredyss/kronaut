// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { SavedTextSettingsPage } from './settings-page.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(cleanup);

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

it('adds a saved text under a new key once the form was closed after a lost answer', async () => {
  const keys: string[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname === '/v1/me') return Response.json(ME);
    if (request.method === 'GET') return Response.json({ items: [] });
    keys.push(request.headers.get('Idempotency-Key') ?? '');
    throw new TypeError('network down');
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <SavedTextSettingsPage />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const add = async (count: number) => {
    fireEvent.click(await screen.findByRole('button', { name: 'Add saved text' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sign-off' } });
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Cheers' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(keys).toHaveLength(count));
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  };
  await add(1);
  await add(2);
  expect(keys[1]).not.toBe(keys[0]);
});

it('keeps the add form open while its save is pending', async () => {
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname === '/v1/me') return Response.json(ME);
    if (request.method === 'GET') return Response.json({ items: [] });
    return new Promise<Response>(() => undefined);
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <SavedTextSettingsPage />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Add saved text' }));
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sign-off' } });
  fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Cheers' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() =>
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', true),
  );
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Text'), { target: { value: '' } });
  fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
  expect(screen.queryByLabelText('Name')).not.toBeNull();
});
