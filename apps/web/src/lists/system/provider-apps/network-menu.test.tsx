// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { ME, PROVIDER_APPS } from './testing.tsx';

afterEach(cleanup);

const APPS = '/v1/workspaces/ws_1/system/provider-apps';

function open(
  path: string,
  apps: () => Response = () => Response.json({ providers: PROVIDER_APPS }),
) {
  const requests: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const requested = new URL((input as Request).url).pathname;
      requests.push(requested);
      if (requested === '/v1/me') return Response.json(ME);
      if (requested === APPS) return apps();
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, requests };
}

async function networksEntry(): Promise<HTMLElement> {
  const nav = await screen.findByRole('navigation', { name: 'Settings sections' });
  const link = await within(nav).findByRole('link', { name: 'Networks' });
  return link.closest('li') as HTMLElement;
}

async function subItems(): Promise<HTMLElement[]> {
  return within(await networksEntry()).findAllByRole('listitem');
}

function current(entry: HTMLElement) {
  return within(entry)
    .getAllByRole('link')
    .filter((link) => link.hasAttribute('aria-current'))
    .map((link) => [link.textContent, link.getAttribute('aria-current')]);
}

describe('networks in the settings menu', () => {
  it('shows each network under Networks, in the order of the list, with a link to its page', async () => {
    open('/settings/networks');
    const links = (await subItems()).map((item) => within(item).getByRole('link'));
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Bluesky', '/settings/networks/bluesky'],
      ['Instagram', '/settings/networks/instagram'],
      ['X', '/settings/networks/x_com'],
      ['YouTube', '/settings/networks/youtube'],
    ]);
    expect(current(await networksEntry())).toEqual([['Networks', 'page']]);
  });

  it('marks Networks whatever else the address carries', async () => {
    open('/settings/networks?from=mail');
    await subItems();
    expect(current(await networksEntry())).toEqual([['Networks', 'page']]);
  });

  it('marks the open network, and switches to another one', async () => {
    const { router } = open('/settings/networks/instagram');
    await subItems();
    const entry = await networksEntry();
    expect(current(entry)).toEqual([
      ['Networks', 'true'],
      ['Instagram', 'page'],
    ]);
    fireEvent.click(within(entry).getByRole('link', { name: 'YouTube' }));
    await waitFor(() =>
      expect(current(entry)).toEqual([
        ['Networks', 'true'],
        ['YouTube', 'page'],
      ]),
    );
    expect(router.state.location.pathname).toBe('/settings/networks/youtube');
  });

  it('stays closed on the other settings pages, without a request', async () => {
    const { requests } = open('/settings/account');
    const entry = await networksEntry();
    expect(within(entry).queryAllByRole('listitem')).toEqual([]);
    expect(current(entry)).toEqual([]);
    expect(requests).not.toContain(APPS);
  });

  it('keeps the Networks entry when the networks cannot be loaded', async () => {
    open('/settings/networks', () =>
      Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 }),
    );
    await screen.findByRole('alert');
    expect(within(await networksEntry()).queryAllByRole('listitem')).toEqual([]);
  });
});
