// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { ReviewLinkSettingsPage } from './settings-page.tsx';

afterEach(cleanup);

const LINKS = '/v1/workspaces/ws_1/review-links';
const ERASE = `${LINKS}/rl_1/erase-reviewer`;
const PASSWORD = '/v1/auth/reauthenticate';

const LINK = {
  id: 'rl_1',
  postIds: ['post_1'],
  inviteeEmail: 'ana@example.test',
  inviteeName: 'Ana',
  erased: false,
  canComment: true,
  canDecide: true,
  language: 'en',
  status: 'expired',
  expiresAt: '2026-12-29T00:00:00.000Z',
  createdAt: '2026-12-14T00:00:00.000Z',
  createdBy: 'usr_1',
  revokedAt: null,
  revokedBy: null,
  lastUsedAt: null,
};

const RESTING = {
  reviewLinkIds: ['rl_1', 'rl_2'],
  scheduledPosts: 3,
  posts: [
    { id: 'post_1', excerpt: 'Winter sale', scheduledAt: '2026-12-28T09:00:00.000Z' },
    { id: 'post_2', excerpt: '', scheduledAt: null },
  ],
};

interface Setup {
  readonly role?: string;
  readonly preview?: object;
  readonly refusals?: readonly Response[];
  readonly unreadable?: number;
  readonly older?: boolean;
}

function refusal(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? [] : [{ path: 'authorization', code: detail }];
  return Response.json({ error: { code, message: code, requestId: 'r', details } }, { status });
}

function listed(address: string, link: object, older: boolean): Response {
  if (!older || new URL(address).searchParams.get('cursor') === 'rl_new') {
    return Response.json({ items: [link], nextCursor: null });
  }
  const newer = { ...LINK, id: 'rl_new', inviteeName: 'Eve' };
  return Response.json({ items: [newer], nextCursor: 'rl_new' });
}

function mount({
  role = 'admin',
  preview = RESTING,
  refusals = [],
  unreadable = 0,
  older = false,
}: Setup = {}) {
  let failures = unreadable;
  const calls: string[] = [];
  const waiting = [...refusals];
  let link: object = LINK;
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    if (path === '/v1/me') {
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
      });
    }
    if (path === LINKS) return listed(request.url, link, older);
    if (request.method === 'GET') {
      if (failures === 0) return Response.json(preview);
      failures -= 1;
      return refusal(404, 'not_found');
    }
    calls.push(path);
    if (path === PASSWORD) return Response.json({ reauthenticatedAt: LINK.createdAt });
    const refused = waiting.shift();
    if (refused !== undefined) return refused;
    link = {
      ...LINK,
      erased: true,
      status: 'revoked',
      inviteeName: null,
      revokedAt: LINK.createdAt,
    };
    return new Response(null, { status: 204 });
  };
  const root = createRootRoute();
  const page = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: ReviewLinkSettingsPage,
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <RouterProvider router={router as never} />
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return calls;
}

async function openDialog(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Erase this reviewer' }));
  return await screen.findByRole('dialog');
}

function confirm(dialog: HTMLElement): void {
  fireEvent.click(within(dialog).getByRole('button', { name: 'Erase reviewer' }));
}

describe('erasing a reviewer', () => {
  it('says what goes, what stays and which posts still go out', async () => {
    const calls = mount();
    const dialog = await openDialog();
    expect(within(dialog).getByRole('heading', { name: 'Erase Ana?' })).toBeTruthy();
    expect(within(dialog).getByText(/^All 2 review links to this address/)).toBeTruthy();
    expect(within(dialog).getByText(/^3 scheduled posts still go out/)).toBeTruthy();
    const post = within(dialog).getByRole('link', { name: 'Winter sale' });
    expect(post.getAttribute('href')).toBe('/posts/post_1');
    expect(within(dialog).getByRole('link', { name: 'Post without text' })).toBeTruthy();
    expect(within(dialog).getByText('and 1 more')).toBeTruthy();
    expect(calls).toEqual([]);
  });

  it('erases and shows the link without the name', async () => {
    const calls = mount({ preview: { ...RESTING, scheduledPosts: 0, posts: [] } });
    const dialog = await openDialog();
    expect(within(dialog).queryByText(/still go/)).toBeNull();
    confirm(dialog);
    expect(await screen.findByText('Erased reviewer')).toBeTruthy();
    expect(calls).toEqual([ERASE]);
    expect(screen.queryByText(/ana@example.test/)).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Erase this reviewer' })).toBeNull();
  });

  it('asks for the password when the last one is too old, then erases', async () => {
    const calls = mount({ refusals: [refusal(403, 'forbidden', 'reauth_required')] });
    confirm(await openDialog());
    await screen.findByText('Erasing a reviewer needs your password.');
    const password = document.querySelector('input[type="password"]') as HTMLInputElement;
    fireEvent.change(password, { target: { value: 'correct horse' } });
    fireEvent.submit(password.closest('form') as HTMLFormElement);
    expect(await screen.findByText('Erased reviewer')).toBeTruthy();
    expect(calls).toEqual([ERASE, PASSWORD, ERASE]);
  });

  it('says so when someone just made a new link, and stays open', async () => {
    mount({ refusals: [refusal(409, 'conflict')] });
    confirm(await openDialog());
    expect((await screen.findByRole('alert')).textContent).toMatch(/just made a new link/);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('loads older links, so every reviewer can be reached', async () => {
    mount({ older: true });
    await screen.findByText('Eve · ana@example.test');
    expect(screen.queryByText('Ana · ana@example.test')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Ana · ana@example.test')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('can be tried again when what it would do cannot be read', async () => {
    mount({ unreadable: 1 });
    fireEvent.click(await screen.findByRole('button', { name: 'Erase this reviewer' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('is not offered to an editor', async () => {
    mount({ role: 'editor' });
    await screen.findByText('Ana · ana@example.test');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Erase this reviewer' })).toBeNull(),
    );
  });
});
