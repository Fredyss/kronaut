// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { channel } from '../../composer/compose/testing.tsx';
import { presetSettings } from '../../records/groups/preset-settings.ts';
import type { Group } from '../../records/groups/queries.ts';
import { GroupSettingsPage } from './groups-page.tsx';

afterEach(cleanup);

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};
const GROUP: Group = {
  id: 'grp_a',
  name: 'Launch',
  channelIds: ['acct_sky', 'acct_pins', 'acct_tube', 'acct_chat'],
  savedTextId: null,
  channelSettings: [],
};
const CHANNELS = [
  channel('acct_sky', 'bluesky', 'Sky'),
  {
    ...channel('acct_pins', 'pinterest', 'Pins'),
    settingOptions: { boardId: [{ value: '42', label: 'Recipes' }] },
  },
  channel('acct_tube', 'youtube', 'Tube'),
  channel('acct_chat', 'discord', 'Chat'),
  channel('acct_other', 'youtube', 'Outside'),
];
const TEXTS = [{ id: 'txt_1', name: 'Opening', doc: { type: 'doc' }, channelCount: 0 }];

interface Setup {
  readonly group?: Partial<Group>;
  readonly texts?: readonly unknown[];
  readonly refuse?: { readonly code: string; readonly details: readonly unknown[] };
  readonly removed?: string;
  readonly held?: Promise<void>;
  readonly channels?: readonly unknown[];
}

async function openPreset(setup: Setup = {}) {
  const { group = {}, texts = TEXTS, refuse, removed, held, channels = CHANNELS } = setup;
  let stored: Group = { ...GROUP, ...group };
  const writes: [string, unknown][] = [];
  const write = async (request: Request, path: string) => {
    const body = await request.json();
    writes.push([path.replace('/v1/workspaces/ws_1/groups/grp_a/', ''), body]);
    await held;
    if (removed !== undefined) {
      stored = { ...stored, channelIds: stored.channelIds.filter((id) => id !== removed) };
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    }
    if (refuse !== undefined) {
      return Response.json({ error: { ...refuse, message: '' } }, { status: 422 });
    }
    const [, channelId] = /channels\/([^/]+)\/settings$/.exec(path) ?? [];
    stored =
      channelId === undefined
        ? { ...stored, savedTextId: body.savedTextId }
        : {
            ...stored,
            channelSettings: [
              ...stored.channelSettings.filter((entry) => entry.channelId !== channelId),
              { channelId, settings: { ...presetSettings(stored, channelId), ...body.settings } },
            ],
          };
    return Response.json(stored);
  };
  const reads: Readonly<Record<string, () => unknown>> = {
    '/v1/me': () => ME,
    '/v1/workspaces/ws_1/groups': () => ({ items: [stored] }),
    '/v1/workspaces/ws_1/channels': () => ({ items: channels }),
    '/v1/workspaces/ws_1/saved-texts': () => ({ items: texts }),
  };
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    return request.method === 'GET' ? Response.json(reads[path]?.()) : await write(request, path);
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <GroupSettingsPage />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Preset of group Launch' }));
  return { dialog: within(await screen.findByRole('dialog')), writes };
}

type Opened = Awaited<ReturnType<typeof openPreset>>;

async function pick({ dialog, writes }: Opened, name: string, value: string) {
  const select = await dialog.findByRole<HTMLSelectElement>('combobox', { name });
  await waitFor(() => expect(select.disabled).toBe(false));
  const before = writes.length;
  fireEvent.change(select, { target: { value } });
  await waitFor(() => expect(writes.length).toBe(before + 1));
  await waitFor(() => expect(select.disabled).toBe(false));
  expect(select.value).toBe(value);
}

describe('group preset dialog', () => {
  it('picks and clears the starter text', async () => {
    const opened = await openPreset();
    const { dialog, writes } = opened;
    await pick(opened, 'Starter text', 'txt_1');
    expect(await dialog.findByText('Preset saved')).toBeDefined();
    await pick(opened, 'Starter text', '');
    expect(writes).toEqual([
      ['saved-text', { savedTextId: 'txt_1' }],
      ['saved-text', { savedTextId: null }],
    ]);
  });

  it('points to saved texts while there are none', async () => {
    const { dialog } = await openPreset({ texts: [] });
    expect(await dialog.findByText('Add a text under Saved texts first.')).toBeDefined();
  });

  it('says when the picked text is gone', async () => {
    const details = [{ path: 'body.savedTextId', code: 'not_found' }];
    const { dialog } = await openPreset({ refuse: { code: 'unprocessable', details } });
    const select = await dialog.findByRole('combobox', { name: 'Starter text' });
    fireEvent.change(select, { target: { value: 'txt_1' } });
    expect((await dialog.findByRole('alert')).textContent).toBe(
      'This saved text no longer exists. Choose another one.',
    );
    expect(dialog.queryByText('Preset saved')).toBeNull();
  });

  it('shows a text it can’t find as unavailable, so it can still be cleared', async () => {
    const { dialog, writes } = await openPreset({ group: { savedTextId: 'txt_9' }, texts: [] });
    expect(await dialog.findByRole('option', { name: 'Unavailable text' })).toBeDefined();
    fireEvent.change(dialog.getByRole('combobox', { name: 'Starter text' }), {
      target: { value: '' },
    });
    expect(await dialog.findByText('Add a text under Saved texts first.')).toBeDefined();
    expect(writes).toEqual([['saved-text', { savedTextId: null }]]);
  });

  it('offers settings only for member channels that have some', async () => {
    const { dialog } = await openPreset();
    expect(await dialog.findByRole('group', { name: 'Pins Pinterest' })).toBeDefined();
    expect(dialog.getAllByRole('group').length).toBe(3);
    expect(dialog.queryByRole('group', { name: 'Outside YouTube' })).toBeNull();
  });

  it('names a channel without a name by its network, once, here and among the members', async () => {
    const { dialog } = await openPreset({ channels: [channel('acct_tube', 'youtube', '')] });
    const preset = await dialog.findByRole('group', { name: 'YouTube' });
    expect(preset.querySelector('p')?.textContent?.trim()).toBe('YouTube');
    cleanup();
    await openPreset({ channels: [channel('acct_tube', 'youtube', '')] });
    fireEvent.click(screen.getByRole('button', { name: 'Channels of group Launch' }));
    expect(await screen.findByRole('checkbox', { name: 'YouTube' })).toBeDefined();
  });

  it('sends only the changed setting, so it can’t undo a change the page has not seen', async () => {
    const opened = await openPreset();
    const { writes } = opened;
    await pick(opened, 'Board', '42');
    await pick(opened, 'Visibility', 'unlisted');
    await pick(opened, 'Audience', 'not_kids');
    await pick(opened, 'Visibility', '');
    expect(writes).toEqual([
      ['channels/acct_pins/settings', { settings: { boardId: '42' } }],
      ['channels/acct_tube/settings', { settings: { privacy: 'unlisted' } }],
      ['channels/acct_tube/settings', { settings: { madeForKids: false } }],
      ['channels/acct_tube/settings', { settings: { privacy: null } }],
    ]);
  });

  it('turns a Discord switch on and off', async () => {
    const { dialog, writes } = await openPreset();
    const silent = () => dialog.findByRole('switch', { name: 'Send without notifications' });
    fireEvent.click(await silent());
    await waitFor(async () => expect((await silent()).getAttribute('aria-checked')).toBe('true'));
    await waitFor(async () => expect((await silent()).hasAttribute('disabled')).toBe(false));
    fireEvent.click(await silent());
    await waitFor(() => expect(writes.length).toBe(2));
    expect(writes.map(([, body]) => body)).toEqual([
      { settings: { silent: true } },
      { settings: { silent: null } },
    ]);
  });

  it('shows the new value while its save is on the way', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { dialog } = await openPreset({ held });
    for (const [name, value] of [
      ['Starter text', 'txt_1'],
      ['Board', '42'],
    ] as const) {
      const select = await dialog.findByRole<HTMLSelectElement>('combobox', { name });
      fireEvent.change(select, { target: { value } });
      await waitFor(() => expect(select.disabled).toBe(true));
      expect(select.value).toBe(value);
    }
    expect(dialog.queryByText('Preset saved')).toBeNull();
    release();
    await waitFor(() => expect(dialog.getAllByText('Preset saved').length).toBe(2));
  });

  it('says that a save failed when the channel has left the group meanwhile', async () => {
    const { dialog, writes } = await openPreset({ removed: 'acct_pins' });
    fireEvent.change(await dialog.findByRole('combobox', { name: 'Board' }), {
      target: { value: '42' },
    });
    const pins = within(dialog.getByRole('group', { name: 'Pins Pinterest' }));
    expect((await pins.findByRole('alert')).textContent).not.toBe('');
    expect(writes.length).toBe(1);
  });

  it('says when no channel in the group has settings', async () => {
    const { dialog } = await openPreset({ group: { channelIds: ['acct_sky'] } });
    expect(await dialog.findByText('No channel in this group has settings to save.')).toBeDefined();
  });
});
