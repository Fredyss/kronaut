// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const OPERATOR = { instanceAdmin: true, instanceAdminsConfigured: true };
const UNLISTED = { instanceAdmin: false, instanceAdminsConfigured: false };
const MEMBER = { instanceAdmin: false, instanceAdminsConfigured: true };

const ALL_READY = [
  'bluesky',
  'discord',
  'discord_bot',
  'facebook',
  'instagram',
  'linkedin',
  'mastodon',
  'pinterest',
  'telegram',
  'threads',
  'tiktok',
  'x_com',
  'youtube',
];

interface Server {
  readonly viewer: typeof OPERATOR;
  readonly ready?: readonly string[];
  readonly offered?: readonly string[];
  readonly ownApps?: () => Response;
}

function mount({ viewer, ready = ['mastodon'], offered = ALL_READY, ownApps }: Server) {
  const paths: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const path = new URL((input as Request).url).pathname;
      paths.push(path);
      if (path === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
          ...viewer,
        });
      }
      if (path === '/v1/workspaces/ws_1/channels') return Response.json({ items: [] });
      if (path === '/v1/workspaces/ws_1/channels/providers') {
        const connect = (id: string) => (id === 'telegram' ? 'chat' : 'redirect');
        return Response.json({
          items: ready.map((id) => ({
            id,
            availability: 'stable',
            connect: connect(id),
            instance: false,
            loginHint: false,
          })),
          connectPaths: Object.fromEntries(offered.map((id) => [id, connect(id)])),
        });
      }
      if (path === '/v1/workspaces/ws_1/provider-apps') {
        return (
          ownApps?.() ??
          Response.json({ supported: ['telegram', 'x_com'], bots: ['telegram'], items: [] })
        );
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/channels'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { paths };
}

async function openDialog(server: Server) {
  const page = mount(server);
  fireEvent.click(await screen.findByRole('button', { name: 'Add channel' }));
  const dialog = await screen.findByRole('dialog', { name: 'Connect a channel' });
  return { ...page, dialog };
}

function setupLinks(dialog: HTMLElement): (string | null)[] {
  return within(dialog)
    .queryAllByRole('link')
    .map((link) => link.getAttribute('href'))
    .filter((href) => href?.startsWith('/settings') === true);
}

warmUp(async () => {
  mount({ viewer: OPERATOR });
  fireEvent.click(await screen.findByRole('button', { name: 'Add channel' }, COLD));
  await screen.findByRole('dialog', { name: 'Connect a channel' }, COLD);
});

describe('setting up a network from the add dialog', () => {
  it('links each missing network to its guide for the person who runs the server', async () => {
    const { dialog } = await openDialog({ viewer: OPERATOR });
    const ready = within(dialog).getByRole('region', { name: 'Ready to connect' });
    expect(within(ready).getAllByRole('button')).toHaveLength(1);
    expect(within(ready).getByRole('button', { name: 'Connect Mastodon' })).toBeDefined();

    const missing = within(dialog).getByRole('region', { name: 'Not set up yet' });
    expect(
      within(missing).getByRole('link', { name: 'Instagram Setup guide' }).getAttribute('href'),
    ).toBe('/settings/networks/instagram');
    expect(
      within(missing).getByRole('link', { name: 'Telegram Set up the bot' }).getAttribute('href'),
    ).toBe('/settings/workspace-apps');
    expect(setupLinks(dialog)).toHaveLength(ALL_READY.length - 1);
    expect(within(missing).queryAllByRole('button')).toHaveLength(0);
  });

  it.each([
    ['misconfigured', 'X Fix your own app', '/settings/workspace-apps'],
    ['disabled', 'X Setup guide', '/settings/networks/x_com'],
  ])('sends an instance admin with a %s own app to the right place', async (status, name, href) => {
    const app = { provider: 'x_com', clientId: 'id', status, createdAt: '', updatedAt: '' };
    const { dialog, paths } = await openDialog({
      viewer: OPERATOR,
      ownApps: () => Response.json({ supported: ['x_com'], bots: [], items: [app] }),
    });
    await waitFor(() => expect(paths).toContain('/v1/workspaces/ws_1/provider-apps'));
    const link = await within(dialog).findByRole('link', { name });
    expect(link.getAttribute('href')).toBe(href);
  });

  it('points an owner to the public guide while the server names no operator', async () => {
    const { dialog } = await openDialog({ viewer: UNLISTED });
    expect(within(dialog).getByText(/If you run the server, follow the guide/)).toBeDefined();
    expect(within(dialog).getByRole('link', { name: 'Setup guide' }).getAttribute('href')).toBe(
      'https://docs.kronautai.com/self-hosting/network-apps',
    );
  });

  it('tells everyone else whom to ask, and links only what they can set up', async () => {
    const { dialog } = await openDialog({ viewer: MEMBER });
    expect(await within(dialog).findByRole('link', { name: 'X Add your own app' })).toBeDefined();
    expect(setupLinks(dialog)).toEqual(['/settings/workspace-apps', '/settings/workspace-apps']);
    expect(
      within(dialog).getByText(
        'You can set up the networks with a link yourself. For the others, ask the person who runs this server.',
      ),
    ).toBeDefined();
    const instagram = within(dialog).getByRole('button', { name: 'Connect Instagram' });
    expect(instagram.hasAttribute('disabled')).toBe(true);
  });

  it('keeps the Telegram link when the own apps cannot be read', async () => {
    const { dialog, paths } = await openDialog({
      viewer: MEMBER,
      ownApps: () => Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 }),
    });
    await waitFor(() => expect(paths).toContain('/v1/workspaces/ws_1/provider-apps'));
    expect(within(dialog).getByRole('link', { name: 'Telegram Set up the bot' })).toBeDefined();
    expect(within(dialog).getByRole('button', { name: 'Connect X' })).toBeDefined();
  });

  it('links nothing for a network this server does not offer', async () => {
    const { dialog } = await openDialog({ viewer: OPERATOR, offered: ['mastodon', 'threads'] });
    expect(setupLinks(dialog)).toEqual(['/settings/networks/threads']);
  });

  it('only asks when no missing network can be set up by the reader', async () => {
    const { dialog } = await openDialog({ viewer: MEMBER, ready: ['telegram', 'x_com'] });
    expect(
      within(dialog).getByText(
        'Ask the person who runs this server to set up the network you need.',
      ),
    ).toBeDefined();
    expect(setupLinks(dialog)).toEqual([]);
  });

  it('keeps the setup links inside the keyboard loop of the dialog', async () => {
    const { dialog } = await openDialog({ viewer: OPERATOR });
    const connect = within(dialog).getByRole('button', { name: 'Connect Mastodon' });
    connect.focus();
    expect(fireEvent.keyDown(connect, { key: 'Tab' })).toBe(true);
    const last = within(dialog).getAllByRole('link').at(-1) as HTMLElement;
    last.focus();
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Close' }));
  });

  it('starts on the first setup link when nothing is ready', async () => {
    const { dialog } = await openDialog({ viewer: OPERATOR, ready: [] });
    expect(document.activeElement).toBe(
      within(dialog).getByRole('link', { name: 'Bluesky Setup guide' }),
    );
  });

  it('offers the button inside the empty box', async () => {
    mount({ viewer: OPERATOR });
    const box = (await screen.findByRole('heading', { name: 'No channels yet' })).parentElement;
    expect(
      await within(box as HTMLElement).findByRole('button', { name: 'Add channel' }),
    ).toBeDefined();
    expect(screen.getAllByRole('button', { name: 'Add channel' })).toHaveLength(1);
  });

  it('shows no setup part once every network is ready', async () => {
    const { dialog } = await openDialog({ viewer: OPERATOR, ready: ALL_READY });
    expect(within(dialog).queryByRole('region', { name: 'Not set up yet' })).toBeNull();
  });
});
