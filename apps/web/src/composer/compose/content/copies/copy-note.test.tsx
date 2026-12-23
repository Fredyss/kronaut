// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { channel, mount, post, warmComposer } from '../../testing.tsx';

vi.mock('../editor.tsx', async () => ({
  default: (await import('../../testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_ig', 'instagram', 'Ada on Instagram'),
  channel('acct_masto', 'mastodon', 'Ada on Mastodon'),
  channel('acct_li', 'linkedin', 'Ada on LinkedIn'),
];
const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const UNCHANGED = "This change doesn't reach Ada on Bluesky. Customized content stays as it is.";
const BEHIND = /^The content in All channels has changed since you last edited this version/;

function doc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function opened() {
  const base = post('scheduled', 'scheduled');
  const [bluesky] = base.destinations;
  const main = (text: string) => [{ position: 0, role: 'main', doc: doc(text), media: [] }];
  return {
    ...base,
    id: POST_ID,
    seriesId: null,
    items: main('Shared'),
    variants: [{ items: main('Own') }],
    destinations: [
      { ...bluesky, variant: 0 },
      { ...bluesky, id: 'destination_9', accountId: 'acct_masto', provider: 'mastodon' },
    ],
  };
}

function start(url?: string) {
  return mount((call) => {
    if (call.path.endsWith('/channels')) return Response.json({ items: CHANNELS });
    return call.path.endsWith(`/posts/${POST_ID}`) ? Response.json(opened()) : undefined;
  }, url);
}

const write = async (text: string, label = 'Text') =>
  fireEvent.change(await screen.findByLabelText(label), { target: { value: text } });
const tab = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }));

async function customized() {
  start();
  await write('Hello');
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Mastodon/ }));
  tab(/Ada on Bluesky/);
  fireEvent.click(screen.getByRole('button', { name: 'Customize for Ada on Bluesky' }));
  await write('Hello Bluesky');
  tab(/All channels/);
}

warmComposer();

describe('a customized copy and the shared content', () => {
  it('says which channel a change to the shared text does not reach', async () => {
    await customized();
    expect(screen.queryByText(UNCHANGED)).toBeNull();
    await write('Hello again');
    expect(screen.getByText(UNCHANGED)).toBeDefined();
    await write('Hello');
    expect(screen.queryByText(UNCHANGED)).toBeNull();
  });

  it('warns on the copy too, until the copy is edited', async () => {
    await customized();
    await write('Hello again');
    tab(/Ada on Bluesky/);
    expect(screen.getByText(BEHIND)).toBeDefined();
    await write('Hello again Bluesky');
    expect(screen.queryByText(BEHIND)).toBeNull();
    tab(/All channels/);
    expect(screen.queryByText(UNCHANGED)).toBeNull();
  });

  it('stops once the channel uses the shared content again', async () => {
    await customized();
    await write('Hello again');
    tab(/Ada on Bluesky/);
    fireEvent.click(screen.getByRole('button', { name: 'Use the content from All channels' }));
    expect(screen.queryByText(BEHIND)).toBeNull();
    tab(/All channels/);
    expect(screen.queryByText(UNCHANGED)).toBeNull();
  });

  it('counts a reply added to the shared content as a change', async () => {
    await customized();
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    await screen.findByLabelText('Reply 1');
    expect(screen.queryByText(UNCHANGED)).toBeNull();
    await write('More', 'Reply 1');
    expect(screen.getByText(UNCHANGED)).toBeDefined();
  });

  it('leaves out a channel that takes no replies when only a reply changed', async () => {
    await customized();
    fireEvent.click(screen.getByRole('checkbox', { name: /Ada on LinkedIn/ }));
    tab(/Ada on LinkedIn/);
    fireEvent.click(screen.getByRole('button', { name: 'Customize for Ada on LinkedIn' }));
    tab(/All channels/);
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    await write('More', 'Reply 1');
    expect(screen.getByText(UNCHANGED)).toBeDefined();
    await write('Hello again');
    expect(
      screen.getByText(/^This change doesn't reach Ada on Bluesky and Ada on LinkedIn/),
    ).toBeDefined();
  });

  it('forgets a channel that is no longer picked', async () => {
    await customized();
    await write('Hello again');
    fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Bluesky/ }));
    expect(screen.queryByText(UNCHANGED)).toBeNull();
  });

  it('compares a saved post with the shared text it was opened with', async () => {
    start(`/compose?post=${POST_ID}`);
    expect(((await screen.findByLabelText('Text')) as HTMLTextAreaElement).value).toBe('Shared');
    expect(screen.queryByText(UNCHANGED)).toBeNull();
    await write('Shared, changed');
    expect(screen.getByText(UNCHANGED)).toBeDefined();
  });
});
