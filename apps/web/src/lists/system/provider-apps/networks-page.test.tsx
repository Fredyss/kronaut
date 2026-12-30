// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { PROVIDER_APPS, providerApp } from './testing.tsx';

afterEach(cleanup);

const APPS = '/v1/workspaces/ws_1/system/provider-apps';
const BADGES = ['Set up', 'Needs fixing', 'Turned off', 'Not set up'];

interface Viewer {
  readonly role: string;
  readonly instanceAdmin: boolean;
}

const OWNER: Viewer = { role: 'owner', instanceAdmin: true };

function me({ role, instanceAdmin }: Viewer) {
  return {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    instanceAdmin,
    instanceAdminsConfigured: true,
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
    closedWorkspaces: [],
  };
}

function notFound(): Response {
  return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
}

function mount(apps: () => Promise<Response>, viewer: Viewer = OWNER, path = '/settings/networks') {
  const paths: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const requested = new URL((input as Request).url).pathname;
      paths.push(requested);
      if (requested === '/v1/me') return Response.json(me(viewer));
      if (requested === APPS) return apps();
      return notFound();
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, appRequests: () => paths.filter((requested) => requested === APPS).length };
}

function answer(providers: readonly object[]) {
  return async () => Response.json({ providers });
}

async function rows(): Promise<HTMLElement[]> {
  const card = await screen.findByRole('region', { name: 'Networks on this server' });
  return within(card).findAllByRole('listitem');
}

function badgesIn(element: HTMLElement): string[] {
  return BADGES.filter((text) => within(element).queryByText(text) !== null);
}

describe('networks settings', () => {
  it('lists every network in response order with its state and a link to its guide', async () => {
    mount(answer(PROVIDER_APPS));
    const list = await rows();
    const shown = list.map((row) => ({
      href: within(row).getByRole('link').getAttribute('href'),
      badges: badgesIn(row),
    }));
    expect(shown).toEqual([
      { href: '/settings/networks/bluesky', badges: ['Turned off'] },
      { href: '/settings/networks/instagram', badges: ['Needs fixing'] },
      { href: '/settings/networks/x_com', badges: ['Set up'] },
      { href: '/settings/networks/youtube', badges: ['Not set up'] },
    ]);
  });

  it('keeps the order of the response rather than sorting it', async () => {
    mount(answer([providerApp('youtube', 'none'), providerApp('bluesky', 'active')]));
    const [first, second] = await rows();
    expect(within(first as HTMLElement).getByText('YouTube')).toBeDefined();
    expect(within(second as HTMLElement).getByText('Bluesky')).toBeDefined();
  });

  it('opens the guide of the selected network', async () => {
    const page = mount(answer(PROVIDER_APPS));
    const [, instagram] = await rows();
    fireEvent.click(within(instagram as HTMLElement).getByRole('link'));
    expect(await screen.findByRole('heading', { name: 'Set up the app' })).toBeDefined();
    expect(page.router.state.location.pathname).toBe('/settings/networks/instagram');
  });

  it('has its own entry in the settings menu, and says where Telegram is set up', async () => {
    mount(answer(PROVIDER_APPS));
    await rows();
    const nav = screen.getByRole('navigation', { name: 'Settings sections' });
    expect(within(nav).getByRole('link', { name: 'Networks' }).getAttribute('href')).toBe(
      '/settings/networks',
    );
    expect(screen.getByText(/^Mastodon needs no setup\./)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Open Own apps' }).getAttribute('href')).toBe(
      '/settings/workspace-apps',
    );
  });

  it('shows the loading text while the request is pending', async () => {
    mount(() => new Promise<Response>(() => {}));
    expect(await screen.findByRole('heading', { name: 'Networks' })).toBeDefined();
    expect(await screen.findByText('Loading…')).toBeDefined();
  });

  it.each(['/settings/networks', '/settings/networks/x_com'])(
    'shows the error on %s',
    async (path) => {
      const refuse = async () =>
        Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 });
      mount(refuse, OWNER, path);
      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toBe('Something went wrong. Try again.');
    },
  );

  it('says so when no network needs an app', async () => {
    mount(answer([]));
    expect(await screen.findByText('No network on this server needs an app.')).toBeDefined();
  });

  for (const path of ['/settings/networks', '/settings/networks/x_com']) {
    for (const viewer of [
      { role: 'editor', instanceAdmin: true },
      { role: 'owner', instanceAdmin: false },
    ]) {
      it(`redirects a ${viewer.role} (instance admin ${viewer.instanceAdmin}) from ${path} without a request`, async () => {
        const page = mount(answer(PROVIDER_APPS), viewer, path);
        await waitFor(() => expect(page.router.state.location.pathname).toBe('/settings/account'));
        const nav = await screen.findByRole('navigation', { name: 'Settings sections' });
        expect(within(nav).queryByRole('link', { name: 'Networks' })).toBeNull();
        expect(page.appRequests()).toBe(0);
      });
    }
  }
});
