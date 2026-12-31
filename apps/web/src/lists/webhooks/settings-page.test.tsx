// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { WebhookSettingsPage } from './settings-page.tsx';

afterEach(cleanup);

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

const STAMP = '2026-11-26T10:00:00.000Z';
const SECRET = 'whsec_CANARY_shown_once';
const BASE = '/v1/workspaces/ws_1/webhooks';

function endpoint(id: string, url: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    url,
    description: null,
    events: ['destination.failed'],
    enabled: true,
    disabledReason: null,
    consecutiveFailures: 0,
    failingSince: null,
    paused: false,
    previousSecretExpiresAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}

type Row = ReturnType<typeof endpoint>;

function unprocessable(code: string) {
  const details = [{ path: 'body.url', code }];
  return Response.json({ error: { code: 'unprocessable', message: '', details } }, { status: 422 });
}

function edited(method: string, endpoint: Row | undefined, url: string) {
  if (method === 'PATCH') {
    return endpoint?.url === 'https://refusing.example.com/in'
      ? unprocessable('events_refused')
      : Response.json(endpoint);
  }
  if (url === 'https://lost.example.com/in') return unprocessable('url_unchanged');
  return Response.json({ ...endpoint, url, secret: SECRET });
}

function listed(path: string, endpoints: Row[]) {
  return Response.json(path === BASE ? { items: endpoints } : { items: [], nextCursor: null });
}

function confirmed(endpoints: Row[]) {
  endpoints.splice(0, endpoints.length, ...endpoints.map((it) => ({ ...it, paused: false })));
  return new Response(null, { status: 204 });
}

function reauthRequired() {
  const details = [{ path: 'authorization', code: 'reauth_required' }];
  return Response.json({ error: { code: 'forbidden', message: '', details } }, { status: 403 });
}

function mount(endpoints: Row[], confirm: (all: Row[]) => Response = confirmed) {
  const calls: string[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/v1/me') return Response.json(ME);
    if (request.method === 'GET') return listed(path, endpoints);
    const text = await request.text();
    calls.push(`${request.method} ${path.replace(BASE, '')} ${text}`);
    if (path.endsWith('/confirm')) return confirm(endpoints);
    if (path.endsWith('/test')) {
      return Response.json(
        { error: { code: 'rate_limited', message: '', details: [] } },
        { status: 429 },
      );
    }
    const body = JSON.parse(text);
    if (request.method === 'PATCH' || path.endsWith('/change-url')) {
      return edited(request.method, endpoints[0], body.url);
    }
    if (body.url === 'http://insecure.example') return unprocessable('url_invalid');
    const created = endpoint('whk_new', body.url, { events: body.events });
    endpoints.push(created);
    return Response.json({ ...created, secret: SECRET }, { status: 201 });
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <WebhookSettingsPage />
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return calls;
}

describe('webhook settings', () => {
  it('creates an endpoint in a modal and shows its secret once', async () => {
    const calls = mount([]);
    fireEvent.click(await screen.findByRole('button', { name: 'Add endpoint' }));
    const dialog = screen.getByRole('dialog', { name: 'Add endpoint' });
    expect(within(dialog).queryByText('Test event')).toBeNull();
    fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), {
      target: { value: 'http://insecure.example' },
    });
    fireEvent.click(within(dialog).getByLabelText(/Post approved/));
    fireEvent.click(within(dialog).getByLabelText(/Failed on a channel/));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText(/Use an https address/)).toBeDefined();

    fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), {
      target: { value: ' https://hooks.example.com/in ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const secret = await screen.findByRole('dialog', { name: 'Signing secret' });
    expect(secret.textContent).toContain(SECRET);
    expect(secret.textContent).toContain("You won't see it again.");
    fireEvent.click(within(secret).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByText(SECRET)).toBeNull());
    expect(await screen.findByText('hooks.example.com')).toBeDefined();
    expect(calls).toEqual([
      'POST  {"url":"http://insecure.example","events":["destination.failed","post.approved"]}',
      'POST  {"url":"https://hooks.example.com/in","events":["destination.failed","post.approved"]}',
    ]);
  });

  it('warns that a new address ends the secret, and shows the new one', async () => {
    const calls = mount([endpoint('whk_1', 'https://hooks.example.com/in')]);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit hooks.example.com' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit endpoint' });
    expect(within(dialog).queryByText(/new signing secret/)).toBeNull();
    const field = within(dialog).getByLabelText('Endpoint URL');
    fireEvent.change(field, { target: { value: 'https://lost.example.com/in' } });
    expect(within(dialog).getByText(/The old one stops working as soon as you save/)).toBeDefined();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByText(/already uses this address/)).toBeDefined();
    fireEvent.change(field, { target: { value: 'https://moved.example.com/in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const secret = await screen.findByRole('dialog', { name: 'Signing secret' });
    expect(secret.textContent).toContain(SECRET);
    expect(calls).toEqual([
      'POST /whk_1/change-url {"url":"https://lost.example.com/in"}',
      'PATCH /whk_1 {"events":["destination.failed"]}',
      'POST /whk_1/change-url {"url":"https://moved.example.com/in"}',
      'PATCH /whk_1 {"events":["destination.failed"]}',
    ]);
  });

  it("shows the new secret even when the events couldn't be saved after it, and says so", async () => {
    mount([endpoint('whk_1', 'https://refusing.example.com/in')]);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit refusing.example.com' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit endpoint' });
    fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), {
      target: { value: 'https://moved.example.com/in' },
    });
    const before = screen.queryAllByText('Endpoint saved').length;
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const secret = await screen.findByRole('dialog', { name: 'Signing secret' });
    expect(secret.textContent).toContain(SECRET);
    expect(screen.queryAllByText('Endpoint saved')).toHaveLength(before);
    expect(screen.getByText(apiErrorMessage('unprocessable'))).toBeDefined();
  });

  it.each([
    ['the same address', 'https://hooks.example.com/'],
    ['the address without its last slash', ' https://hooks.example.com '],
    ['the address in capitals', 'HTTPS://Hooks.Example.com/'],
  ])('keeps the secret when only the events change, with %s', async (_, typed) => {
    const calls = mount([endpoint('whk_1', 'https://hooks.example.com/')]);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit hooks.example.com' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit endpoint' });
    fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), { target: { value: typed } });
    expect(within(dialog).queryByText(/new signing secret/)).toBeNull();
    fireEvent.click(within(dialog).getByLabelText(/Post approved/));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls).toEqual(['PATCH /whk_1 {"events":["destination.failed","post.approved"]}']);
  });

  it('explains an endpoint turned off for failing and the test limit', async () => {
    mount([
      endpoint('whk_1', 'https://down.example.com/in', {
        enabled: false,
        disabledReason: 'failing',
      }),
      endpoint('whk_2', 'https://up.example.com/in'),
    ]);
    expect(await screen.findByText(/turned off because its deliveries kept failing/)).toBeDefined();
    expect(screen.getAllByText(/kept failing/)).toHaveLength(1);
    const sendDown = screen.getByRole('button', { name: 'Send a test event to down.example.com' });
    expect((sendDown as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Send a test event to up.example.com' }));
    expect(await screen.findByText(/too many test events/)).toBeDefined();
  });

  it('confirms an endpoint that a restore paused, and sends it no test before that', async () => {
    const calls = mount([endpoint('whk_1', 'https://back.example.com/in', { paused: true })]);
    expect(await screen.findByText(/^Came back with a backup/)).toBeDefined();
    const test = () =>
      screen.getByRole('button', { name: 'Send a test event to back.example.com' });
    expect((test() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm back.example.com' }));
    expect(await screen.findAllByText(/^Confirmed\. Events are sent while/)).not.toHaveLength(0);
    await waitFor(() => expect(screen.queryByText(/^Came back with a backup/)).toBeNull());
    expect((test() as HTMLButtonElement).disabled).toBe(false);
    expect(calls).toEqual(['POST /whk_1/confirm ']);
  });

  it('says what the password is for when the sign-in is too old to confirm one', async () => {
    mount([endpoint('whk_1', 'https://back.example.com/in', { paused: true })], reauthRequired);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm back.example.com' }));
    const text = 'Confirming what came back with a backup needs your password.';
    expect(await screen.findByText(text)).toBeDefined();
  });
});
