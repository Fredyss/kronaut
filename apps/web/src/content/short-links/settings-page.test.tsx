// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { shortenerKey } from './queries.ts';
import { ShortLinkSettingsPage } from './settings-page.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(cleanup);

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

const shortener = (createdAt: string) => ({
  provider: 'dub',
  baseUrl: 'https://api.dub.co',
  domain: null,
  hasKey: true,
  createdAt,
  updatedAt: createdAt,
});

it('edits a reconnected shortener under a new key, not the one kept for the removed one', async () => {
  const keys: string[] = [];
  let current = shortener('2026-12-16T10:00:00.000Z');
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname === '/v1/me') return Response.json(ME);
    if (request.method === 'GET') {
      return Response.json({ shortener: current });
    }
    keys.push(request.headers.get('Idempotency-Key') ?? '');
    throw new TypeError('network down');
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <ShortLinkSettingsPage />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const save = async (count: number) => {
    const domain = await screen.findByLabelText('Custom domain (optional)');
    fireEvent.change(domain, { target: { value: 'go.test' } });
    fireEvent.submit(domain.closest('form') as HTMLFormElement);
    await vi.waitFor(() => expect(keys).toHaveLength(count));
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false),
    );
  };
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
  await save(1);
  current = shortener('2026-12-16T10:05:00.000Z');
  await act(() => queryClient.invalidateQueries({ queryKey: shortenerKey('ws_1') }));
  await vi.waitFor(() =>
    expect(screen.getByLabelText('Custom domain (optional)')).toHaveProperty('value', ''),
  );
  await save(2);
  expect(keys).toHaveLength(2);
  expect(keys[1]).not.toBe(keys[0]);
});

const KUTT = {
  ...shortener('2026-12-16T10:00:00.000Z'),
  provider: 'kutt',
  baseUrl: 'https://kutt.to',
};

async function openPage(stored: unknown) {
  const sent: unknown[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname === '/v1/me') return Response.json(ME);
    if (request.method === 'GET') return Response.json({ shortener: stored });
    sent.push(await request.json());
    const details = [{ path: 'body.apiKey', code: 'api_key_required' }];
    return Response.json(
      { error: { code: 'unprocessable', message: '', details } },
      { status: 422 },
    );
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <ShortLinkSettingsPage />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  const save = async (label: string, value: string) => {
    const field = screen.getByLabelText(label);
    fireEvent.change(field, { target: { value } });
    fireEvent.submit(field.closest('form') as HTMLFormElement);
    await screen.findByText('Enter the API key again to use the new base URL.');
  };
  return { sent, save };
}

async function edit(stored: unknown) {
  const page = await openPage(stored);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
  return page;
}

async function editKutt() {
  const page = await edit(KUTT);
  await screen.findByText(/If you change the base URL, enter the key again/);
  return page;
}

it('asks for the key again at the key field when a new Kutt base URL needs it', async () => {
  const { sent, save } = await editKutt();
  await save('Base URL', 'https://links.example.test');
  expect(screen.getByLabelText('API key').getAttribute('aria-invalid')).toBe('true');
  expect(sent).toEqual([{ baseUrl: 'https://links.example.test' }]);
});

it('leaves an unedited Kutt base URL out of a save without a key', async () => {
  const { sent, save } = await editKutt();
  await save('Custom domain (optional)', 'go.test');
  expect(sent).toEqual([{ domain: 'go.test' }]);
});

it('sends the Kutt base URL shown together with a typed key', async () => {
  const { sent, save } = await editKutt();
  await save('API key', 'typed-key');
  expect(sent).toEqual([{ baseUrl: 'https://kutt.to', apiKey: 'typed-key' }]);
});

it('still sends a Kutt base URL that was edited and then set back', async () => {
  const { sent, save } = await editKutt();
  await save('Base URL', 'https://links.example.test');
  await save('Base URL', 'https://kutt.to');
  await vi.waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual({ baseUrl: 'https://kutt.to' });
});

it('sends the Dub base URL together with a typed key', async () => {
  const { sent, save } = await edit(shortener('2026-12-16T10:00:00.000Z'));
  await save('API key', 'typed-key');
  expect(sent).toEqual([{ baseUrl: 'https://api.dub.co', apiKey: 'typed-key' }]);
});

it('saves nothing until a field is edited', async () => {
  await editKutt();
  const saveButton = screen.getByRole('button', { name: 'Save' });
  expect(saveButton).toHaveProperty('disabled', true);
  fireEvent.change(screen.getByLabelText('Custom domain (optional)'), {
    target: { value: 'go.test' },
  });
  expect(saveButton).toHaveProperty('disabled', false);
});

it('sends every field when connecting Kutt', async () => {
  const { sent, save } = await openPage(null);
  fireEvent.change(await screen.findByLabelText('Service'), { target: { value: 'kutt' } });
  fireEvent.change(screen.getByLabelText('Base URL'), { target: { value: 'https://kutt.to' } });
  fireEvent.change(screen.getByLabelText('API key'), { target: { value: 'typed-key' } });
  await save('Custom domain (optional)', 'go.test');
  expect(sent).toEqual([
    { provider: 'kutt', baseUrl: 'https://kutt.to', domain: 'go.test', apiKey: 'typed-key' },
  ]);
});
