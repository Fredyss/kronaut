// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { channel, jpeg, mount, type Override, pickFiles, post, warmComposer } from '../testing.tsx';

vi.mock('../content/editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const WS = '/v1/workspaces/ws_1';
const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_disc', 'discord', 'Ada on Discord'),
  channel('acct_pin', 'pinterest', 'Ada on Pinterest'),
  channel('acct_yt', 'youtube', 'Ada on YouTube'),
];

function doc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function group(id: string, name: string, preset: object = {}) {
  return {
    id,
    name,
    channelIds: ['acct_bsky', 'acct_disc', 'acct_pin'],
    savedTextId: 'text_1',
    channelSettings: [{ channelId: 'acct_disc', settings: { silent: true } }],
    ...preset,
  };
}

const TEXTS = [
  { id: 'text_1', name: 'Morning', doc: doc('Good morning!') },
  { id: 'text_2', name: 'Evening', doc: doc('Good evening!') },
];

function start(groups: readonly object[], override: Override = () => undefined, url?: string) {
  return mount((call, count) => {
    const replaced = override(call, count);
    if (replaced !== undefined) return replaced;
    if (call.path === `${WS}/channels`) return Response.json({ items: CHANNELS });
    if (call.path === `${WS}/groups`) return Response.json({ items: groups });
    if (call.path === `${WS}/saved-texts`) return Response.json({ items: TEXTS });
    return undefined;
  }, url);
}

function holdTexts(override: Override = () => undefined) {
  const gate = Promise.withResolvers<void>();
  const channelIds = ['acct_bsky', 'acct_disc'];
  start([group('grp_1', 'Launch', { channelIds })], (call, count) =>
    call.path === `${WS}/saved-texts`
      ? gate.promise.then(() => Response.json({ items: TEXTS }))
      : override(call, count),
  );
  return gate;
}

const text = () => (screen.getByLabelText('Text') as HTMLTextAreaElement).value;
const write = async (value: string) =>
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value } });
const pick = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name: `Add the channels of group ${name}` }));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const tab = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }));
const CHANNEL = { name: /^Ada on Discord/ };
const box = () => screen.getByRole('checkbox', CHANNEL) as HTMLInputElement;
const isOn = (name: string) =>
  screen.getByRole('switch', { name }).getAttribute('aria-checked') === 'true';
const ASK = 'Replace your text with the starter text of group Launch?';
const FILLED = 'The starter text of group Launch is filled in.';
const SILENT = 'Send without notifications';
const EVERYONE = 'Allow @everyone and @here';

warmComposer();

describe('the preset of a group picked in a new post', () => {
  it('fills in the starter text and the settings, and sends both', async () => {
    const { mutations } = start([group('grp_1', 'Launch')]);
    await pick('Launch');
    await waitFor(() => expect(text()).toBe('Good morning!'));
    expect(screen.queryByText(ASK)).toBeNull();
    press('Publish now');
    await waitFor(() => expect(mutations().map((c) => c.path)).toContain(`${WS}/posts`));
    expect(mutations().find((c) => c.path === `${WS}/posts`)?.body).toMatchObject({
      items: [{ role: 'main', doc: doc('Good morning!') }],
      destinations: [
        { accountId: 'acct_bsky', sourceGroupId: 'grp_1' },
        { accountId: 'acct_disc', settings: { silent: true, pingEveryone: false } },
      ],
    });
  });

  it('asks before it replaces written text, and puts the cursor in the text', async () => {
    start([group('grp_1', 'Launch')]);
    await write('Mine');
    await pick('Launch');
    await screen.findByText(ASK);
    expect(text()).toBe('Mine');
    press('Replace');
    expect(text()).toBe('Good morning!');
    expect(document.activeElement).toBe(screen.getByLabelText('Text'));
    expect(screen.queryByText(ASK)).toBeNull();
  });

  it('keeps the written text on request and does not ask again for that group', async () => {
    start([group('grp_1', 'Launch')]);
    await write('Mine');
    await pick('Launch');
    await screen.findByText(ASK);
    press('Keep my text');
    expect(text()).toBe('Mine');
    expect(screen.queryByText(ASK)).toBeNull();
    fireEvent.click(box());
    await pick('Launch');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect([box().checked, screen.queryByText(ASK)]).toEqual([true, null]);
  });

  it('asks for the second of two groups picked at once', async () => {
    const evening = group('grp_2', 'Evening', { channelIds: ['acct_disc'], savedTextId: 'text_2' });
    start([group('grp_1', 'Launch', { channelIds: ['acct_bsky'] }), evening]);
    await pick('Launch');
    await pick('Evening');
    await screen.findByText('Replace your text with the starter text of group Evening?');
    expect(text()).toBe('Good morning!');
  });

  it('leaves a customized copy alone', async () => {
    start([group('grp_1', 'Launch', { channelIds: ['acct_disc'] })]);
    fireEvent.click(await screen.findByRole('checkbox', { name: /^Ada on Bluesky/ }));
    tab(/Ada on Bluesky/);
    press('Customize for Ada on Bluesky');
    await write('Only Bluesky');
    await pick('Launch');
    await screen.findByText(FILLED);
    expect(text()).toBe('Only Bluesky');
    tab(/All channels/);
    expect(text()).toBe('Good morning!');
  });

  it('drops the settings when the channel is picked again by hand', async () => {
    start([group('grp_1', 'Launch')]);
    await pick('Launch');
    tab(/Ada on Discord/);
    expect(isOn(SILENT)).toBe(true);
    fireEvent.click(box());
    fireEvent.click(box());
    tab(/Ada on Discord/);
    expect(isOn(SILENT)).toBe(false);
  });

  it('fills in only the settings the person has not changed in this form', async () => {
    start([group('grp_1', 'Launch')]);
    fireEvent.click(await screen.findByRole('checkbox', CHANNEL));
    tab(/Ada on Discord/);
    fireEvent.click(screen.getByRole('switch', { name: EVERYONE }));
    fireEvent.click(box());
    await pick('Launch');
    tab(/Ada on Discord/);
    expect([isOn(SILENT), isOn(EVERYONE)]).toEqual([true, true]);
  });

  it('drops the settings nobody changed by hand, even after another one was changed', async () => {
    const settings = [{ channelId: 'acct_disc', settings: { pingEveryone: true } }];
    start([group('grp_1', 'Launch', { channelSettings: settings })]);
    await pick('Launch');
    tab(/Ada on Discord/);
    fireEvent.click(screen.getByRole('switch', { name: SILENT }));
    expect([isOn(SILENT), isOn(EVERYONE)]).toEqual([true, true]);
    fireEvent.click(box());
    fireEvent.click(box());
    tab(/Ada on Discord/);
    expect([isOn(SILENT), isOn(EVERYONE)]).toEqual([true, false]);
  });

  it('keeps the cursor in the text when the starter text arrives', async () => {
    const gate = holdTexts();
    await pick('Launch');
    screen.getByLabelText('Text').focus();
    gate.resolve();
    await waitFor(() => expect(text()).toBe('Good morning!'));
    expect(document.activeElement).toBe(screen.getByLabelText('Text'));
    expect(screen.getByText(FILLED)).toBeDefined();
  });

  it('asks when the person writes while the starter text loads', async () => {
    const gate = holdTexts();
    await pick('Launch');
    await write('Mine');
    gate.resolve();
    await screen.findByText(ASK);
    expect(text()).toBe('Mine');
  });

  it('leaves the text alone when the post is already being saved', async () => {
    const saving = Promise.withResolvers<Response>();
    const gate = holdTexts(({ path, method }) =>
      path === `${WS}/posts` && method === 'POST' ? saving.promise : undefined,
    );
    await screen.findByLabelText('Text');
    pickFiles([jpeg('cat.jpg')]);
    await screen.findByLabelText('Alt text for image 1');
    await pick('Launch');
    press('Publish now');
    gate.resolve();
    await screen.findByText(ASK);
    expect(text()).toBe('');
    saving.resolve(Response.json({}, { status: 403 }));
  });

  it('reloads the groups when the starter text no longer exists', async () => {
    const { calls } = start([group('grp_1', 'Launch', { savedTextId: 'text_gone' })]);
    const loads = () => calls.filter(({ path }) => path === `${WS}/groups`).length;
    await pick('Launch');
    await waitFor(() => expect(loads()).toBe(2));
    expect(text()).toBe('');
  });

  it('shows the replaced text when the answer came from a channel tab', async () => {
    start([group('grp_1', 'Launch')]);
    await write('Mine');
    await pick('Launch');
    await screen.findByText(ASK);
    tab(/Ada on Discord/);
    press('Replace');
    expect(text()).toBe('Good morning!');
    expect(document.activeElement).toBe(screen.getByLabelText('Text'));
  });

  it('puts the focus on the open tab when that tab has no text box', async () => {
    start([group('grp_1', 'Launch')]);
    await write('Mine');
    await pick('Launch');
    await screen.findByText(ASK);
    tab(/Ada on Discord/);
    press('Keep my text');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: /Ada on Discord/ }));
  });

  it('asks again for a group whose question another group replaced', async () => {
    const evening = group('grp_2', 'Evening', { channelIds: ['acct_disc'], savedTextId: 'text_2' });
    start([group('grp_1', 'Launch', { channelIds: ['acct_bsky'] }), evening]);
    await write('Mine');
    await pick('Launch');
    await screen.findByText(ASK);
    await pick('Evening');
    await screen.findByText('Replace your text with the starter text of group Evening?');
    fireEvent.click(screen.getByRole('checkbox', { name: /^Ada on Bluesky/ }));
    await pick('Launch');
    await screen.findByText(ASK);
  });

  it.each([
    ['fills in a board the channel offers', '9002', '9002'],
    ['leaves out a board the channel no longer offers', '9999', ''],
  ])('%s', async (_, boardId, shown) => {
    const settings = [{ channelId: 'acct_pin', settings: { boardId } }];
    start([group('grp_1', 'Launch', { channelSettings: settings, savedTextId: null })]);
    await screen.findByLabelText('Text');
    pickFiles([jpeg('cat.jpg')]);
    await screen.findByLabelText('Alt text for image 1');
    await pick('Launch');
    tab(/Ada on Pinterest/);
    const board = screen.getByRole('combobox', { name: 'Board' }) as HTMLSelectElement;
    expect(board.value).toBe(shown);
  });

  it('says when the starter text cannot be loaded and tries again', async () => {
    let broken = true;
    start([group('grp_1', 'Launch')], ({ path }) =>
      path === `${WS}/saved-texts` && broken ? Response.json({}, { status: 403 }) : undefined,
    );
    await pick('Launch');
    await screen.findByText("The starter text of group Launch couldn't be loaded.");
    broken = false;
    press('Try again');
    await waitFor(() => expect(text()).toBe('Good morning!'));
    expect(document.activeElement).toBe(screen.getByLabelText('Text'));
  });
});

it('adds only the channels when the post already exists', async () => {
  const base = post('draft', 'draft');
  const opened = {
    ...base,
    id: POST_ID,
    seriesId: null,
    items: [{ position: 0, role: 'main', doc: { type: 'doc', content: [] }, media: [] }],
    destinations: base.destinations.slice(0, 1),
  };
  start(
    [group('grp_1', 'Launch')],
    ({ path }) => (path === `${WS}/posts/${POST_ID}` ? Response.json(opened) : undefined),
    `/compose?post=${POST_ID}`,
  );
  await pick('Launch');
  tab(/Ada on Discord/);
  expect(isOn(SILENT)).toBe(false);
  await new Promise((resolve) => setTimeout(resolve, 20));
  tab(/All channels/);
  expect(text()).toBe('');
});
