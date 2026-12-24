// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { PROVIDER_APPS, providerApp } from './testing.tsx';

afterEach(cleanup);

const STATUS = '/v1/workspaces/ws_1/system';
const APPS = '/v1/workspaces/ws_1/system/provider-apps';
const BADGES = [
  'Server app active',
  'Server app misconfigured',
  'Server app disabled',
  'No server app',
];
const OTHER_CARDS = ['Publishing goals', 'Background jobs', 'Network incidents'];

const WINDOW = { autoTotal: 0, duplicates: 0, onTimePct: null, unconfirmedPct: null };
const SYSTEM_STATUS = {
  broker: 'ok',
  slo: { day: WINDOW, week: WINDOW, targets: { duplicates: 0, onTimePct: 99, unconfirmedPct: 1 } },
  cron: [],
  incidents: [],
  assistant: null,
  apiVersions: [],
};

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
  };
}

function notFound(): Response {
  return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
}

function mount(apps: () => Promise<Response>, viewer: Viewer = OWNER) {
  const paths: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const path = new URL((input as Request).url).pathname;
      paths.push(path);
      if (path === '/v1/me') return Response.json(me(viewer));
      if (path === STATUS) return Response.json(SYSTEM_STATUS);
      if (path === APPS) return apps();
      return notFound();
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/settings/system'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, appRequests: () => paths.filter((path) => path === APPS).length };
}

function answer(providers: readonly object[]) {
  return async () => Response.json({ providers });
}

async function card(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Network apps' });
}

function row(region: HTMLElement, name: string): HTMLElement {
  const title = within(region).getByText(name, { selector: 'div' });
  const element = title.parentElement?.parentElement;
  if (!element) throw new Error(`no row for ${name}`);
  return element;
}

function badgesIn(element: HTMLElement): string[] {
  return BADGES.filter((text) => within(element).queryByText(text) !== null);
}

function follows(first: Node, second: Node): boolean {
  return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe('network apps card', () => {
  it('lists every provider in response order with one status badge each, after the API versions card', async () => {
    mount(answer(PROVIDER_APPS));
    const region = await card();
    await within(region).findByText('X', { selector: 'div' });
    const apiVersions = screen.getByRole('region', { name: 'Network API versions' });
    expect(follows(apiVersions, region)).toBe(true);

    const expected = [
      ['Bluesky', 'Server app disabled'],
      ['Instagram', 'Server app misconfigured'],
      ['X', 'Server app active'],
      ['YouTube', 'No server app'],
    ] as const;
    const rows = expected.map(([name]) => row(region, name));
    for (const [index, [, badge]] of expected.entries()) {
      expect(badgesIn(rows[index] as HTMLElement)).toEqual([badge]);
    }
    for (let index = 1; index < rows.length; index += 1) {
      expect(follows(rows[index - 1] as Node, rows[index] as Node)).toBe(true);
    }
  });

  it('keeps the order of the response rather than sorting it', async () => {
    mount(answer([providerApp('youtube', 'none'), providerApp('bluesky', 'active')]));
    const region = await card();
    await within(region).findByText('YouTube', { selector: 'div' });
    expect(follows(row(region, 'YouTube'), row(region, 'Bluesky'))).toBe(true);
    expect(badgesIn(row(region, 'Bluesky'))).toEqual(['Server app active']);
  });

  it('shows the workspace apps line and the Own apps link next to an active server app', async () => {
    mount(answer(PROVIDER_APPS));
    const region = await card();
    await within(region).findByText('X', { selector: 'div' });
    const x = row(region, 'X');
    expect(badgesIn(x)).toEqual(['Server app active']);
    expect(within(x).getByText('Workspaces can register their own app.')).toBeDefined();
    const link = within(x).getByRole('link', { name: 'Open Own apps' });
    expect(link.getAttribute('href')).toBe('/settings/workspace-apps');

    for (const name of ['Bluesky', 'Instagram', 'YouTube']) {
      const other = row(region, name);
      expect(within(other).queryByText('Workspaces can register their own app.')).toBeNull();
      expect(within(other).queryByRole('link', { name: 'Open Own apps' })).toBeNull();
    }
    expect(within(region).getAllByRole('link', { name: 'Open Own apps' })).toHaveLength(1);
  });

  it('shows the Own apps link for a provider without a server app', async () => {
    mount(answer([providerApp('x_com', 'none', true)]));
    const region = await card();
    await within(region).findByText('X', { selector: 'div' });
    const x = row(region, 'X');
    expect(badgesIn(x)).toEqual(['No server app']);
    expect(within(x).getByRole('link', { name: 'Open Own apps' })).toBeDefined();
  });

  it('shows the loading text inside the card while the request is pending', async () => {
    mount(() => new Promise<Response>(() => {}));
    expect(await screen.findByRole('region', { name: 'Network API versions' })).toBeDefined();
    const region = await card();
    expect(within(region).getByText('Loading…')).toBeDefined();
  });

  it('shows the error inside the card while the status cards still render', async () => {
    mount(async () =>
      Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 }),
    );
    for (const title of OTHER_CARDS) {
      expect(await screen.findByRole('region', { name: title })).toBeDefined();
    }
    const region = await card();
    const alert = await within(region).findByRole('alert');
    expect(alert.textContent).toBe('Something went wrong. Try again.');
    for (const title of [...OTHER_CARDS, 'Network API versions']) {
      expect(screen.getByRole('region', { name: title })).toBeDefined();
    }
  });

  it('says so when no network needs an app', async () => {
    mount(answer([]));
    const region = await card();
    expect(
      await within(region).findByText('No network on this server needs an app.'),
    ).toBeDefined();
    expect(badgesIn(region)).toEqual([]);
  });

  it('requests the provider apps exactly once per visit', async () => {
    const page = mount(answer(PROVIDER_APPS));
    const region = await card();
    await within(region).findByText('X', { selector: 'div' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(page.appRequests()).toBe(1);
  });

  for (const viewer of [
    { role: 'editor', instanceAdmin: true },
    { role: 'owner', instanceAdmin: false },
  ]) {
    it(`redirects a ${viewer.role} (instance admin ${viewer.instanceAdmin}) without requesting the provider apps`, async () => {
      const page = mount(answer(PROVIDER_APPS), viewer);
      await waitFor(() => expect(page.router.state.location.pathname).toBe('/settings/account'));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByRole('region', { name: 'Network apps' })).toBeNull();
      expect(page.appRequests()).toBe(0);
    });
  }
});
