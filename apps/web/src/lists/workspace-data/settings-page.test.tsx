// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import type { WorkspaceExport } from './exports.ts';
import { WorkspaceDataSettingsPage } from './settings-page.tsx';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const EXPORTS = '/v1/workspaces/ws_1/exports';

function item(change: Partial<WorkspaceExport> = {}): WorkspaceExport {
  return {
    id: 'wexp_1',
    state: 'queued',
    error: null,
    bytes: null,
    requestedBy: 'Ada',
    createdAt: '2026-12-20T10:00:00.000Z',
    finishedAt: null,
    expiresAt: null,
    ...change,
  };
}

const READY = item({
  state: 'ready',
  bytes: 4_730_000_000,
  finishedAt: '2026-12-20T10:05:00.000Z',
  expiresAt: '2026-12-23T10:05:00.000Z',
});

function refusal(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? {} : { details: [{ path: '', code: detail }] };
  return Response.json({ error: { code, message: '', ...details } }, { status });
}

interface Server {
  items: WorkspaceExport[];
  confirmed: boolean;
  passwordWorks: boolean;
  onCreate: (() => Response) | null;
  readonly calls: string[];
}

function show(items: WorkspaceExport[], role = 'owner'): Server {
  const server: Server = {
    items,
    confirmed: true,
    passwordWorks: true,
    onCreate: null,
    calls: [],
  };
  const answer = (method: string, path: string): Response => {
    if (path === '/v1/me') {
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
        closedWorkspaces: [],
      });
    }
    if (path === '/v1/auth/reauthenticate') {
      if (!server.passwordWorks) return refusal(401, 'unauthenticated');
      server.confirmed = true;
      return Response.json({ reauthenticatedAt: '2026-12-20T10:00:00.000Z' });
    }
    if (method === 'GET') return Response.json({ items: server.items });
    if (method === 'DELETE') {
      server.items = server.items.map((one) => ({ ...one, state: 'expired' }));
      return new Response(null, { status: 204 });
    }
    if (!server.confirmed) return refusal(403, 'forbidden', 'reauth_required');
    if (server.onCreate !== null) return server.onCreate();
    server.items = [item({ id: 'wexp_new' }), ...server.items];
    return Response.json(server.items[0], { status: 202 });
  };
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const { pathname } = new URL(request.url);
    if (request.method !== 'GET') server.calls.push(`${request.method} ${pathname}`);
    return answer(request.method, pathname);
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <WorkspaceDataSettingsPage />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return server;
}

async function press(name: string): Promise<void> {
  const button = await screen.findByRole('button', { name });
  await vi.waitFor(() => expect(button).toHaveProperty('disabled', false));
  fireEvent.click(button);
}

async function givePassword(): Promise<void> {
  const field = await screen.findByLabelText('Password');
  fireEvent.change(field, { target: { value: 'correct horse' } });
  await press('Confirm');
}

function watchDownloads(): string[] {
  const urls: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    expect(this.hasAttribute('download')).toBe(true);
    urls.push(this.href);
  });
  return urls;
}

describe('making an export', () => {
  it('says what goes in, and shows it as being made', async () => {
    const server = show([]);
    await screen.findByText(/It does hold personal data/);
    await press('Make an export');
    await screen.findByText('Being made');
    expect(server.calls).toEqual([`POST ${EXPORTS}`]);
    expect(screen.getByRole('button', { name: 'Make an export' })).toHaveProperty('disabled', true);
  });

  it('asks for the password when the server wants it, then sends the same request', async () => {
    const server = show([]);
    server.confirmed = false;
    await press('Make an export');
    await screen.findByText(/An export holds everything in the workspace/);
    expect(screen.queryByRole('alert')).toBeNull();
    await givePassword();
    await screen.findByText('Being made');
    expect(server.calls).toEqual([
      `POST ${EXPORTS}`,
      'POST /v1/auth/reauthenticate',
      `POST ${EXPORTS}`,
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('sends nothing more when the password is wrong or not given', async () => {
    const server = show([]);
    server.confirmed = false;
    server.passwordWorks = false;
    await press('Make an export');
    await givePassword();
    await screen.findByText(/Check the password/);
    await press('Not now');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(server.calls.filter((call) => call.endsWith('/exports'))).toHaveLength(1);
  });

  it('shows the one that someone else has started', async () => {
    const server = show([]);
    server.onCreate = () => {
      server.items = [item({ requestedBy: 'Grace' })];
      return refusal(409, 'conflict');
    };
    await press('Make an export');
    await screen.findByText('An export is already being made.');
    await screen.findByText(/Asked for by Grace/);
  });

  it('says when there were too many today', async () => {
    const server = show([]);
    server.onCreate = () => refusal(429, 'rate_limited');
    await press('Make an export');
    await screen.findByText(/too many exports today/);
  });

  it('says so when whoever asked is no longer a member', async () => {
    show([item({ requestedBy: null })]);
    await screen.findByText(/by someone who is no longer a member/);
  });

  it('looks again every few seconds until it is ready', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const server = show([item({ state: 'running' })]);
    await screen.findByText('Being made');
    server.items = [READY];
    await vi.advanceTimersByTimeAsync(5_000);
    await screen.findByText('Ready');
    await screen.findByText(/^4\.7 GB, available until Dec 2\d, 2026/);
  });
});

describe('an export in the list', () => {
  it('is downloaded only after the password, from the address of the server', async () => {
    const urls = watchDownloads();
    show([READY]);
    await press('Download');
    expect(urls).toEqual([]);
    await givePassword();
    await vi.waitFor(() => expect(urls).toEqual([`http://kronaut.test${EXPORTS}/wexp_1/file`]));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is not downloaded once another owner has deleted it', async () => {
    const urls = watchDownloads();
    const server = show([READY]);
    await press('Download');
    server.items = [{ ...READY, state: 'expired' }];
    await givePassword();
    await screen.findByText('Expired');
    expect(toast).toHaveBeenCalledWith('This export is not available any more.', 'destructive');
    expect(urls).toEqual([]);
  });

  it('is deleted after a question', async () => {
    const server = show([READY]);
    await press('Delete now');
    const dialog = await screen.findByRole('alertdialog');
    expect(server.calls).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete now' }));
    await screen.findByText('Expired');
    expect(server.calls).toEqual([`DELETE ${EXPORTS}/wexp_1`]);
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
  });

  it.each([
    ['internal', /Something went wrong while it was being made/],
    ['no_space', /The server has too little space/],
    ['timed_out', /It took too long/],
  ] as const)('says why it failed (%s), and offers another try', async (error, text) => {
    const server = show([item({ state: 'failed', error })]);
    await screen.findByText(text);
    await press('Try again');
    await screen.findByText('Being made');
    expect(server.calls).toEqual([`POST ${EXPORTS}`]);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

it('shows an admin only that exports belong to owners', async () => {
  show([READY], 'admin');
  await screen.findByText('Only owners can make and download exports.');
  expect(screen.queryByRole('button')).toBeNull();
});
