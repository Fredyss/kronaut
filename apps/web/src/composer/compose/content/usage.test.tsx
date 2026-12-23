// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { channel, mount, warmComposer } from '../testing.tsx';

vi.mock('./editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_masto', 'mastodon', 'Ada on Mastodon'),
];

async function start(length: number) {
  mount((call) =>
    call.path.endsWith('/channels') ? Response.json({ items: CHANNELS }) : undefined,
  );
  await type('Text', length);
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Mastodon/ }));
}

const type = async (label: string, length: number) =>
  fireEvent.change(await screen.findByLabelText(label), { target: { value: 'x'.repeat(length) } });
const warning = () => screen.queryByText(/^Close to the text limit/)?.textContent;

warmComposer();

describe('near the text limit', () => {
  it('stays quiet below nine tenths of the limit', async () => {
    await start(269);
    expect(await screen.findByText('Bluesky 269/300')).toBeDefined();
    expect(warning()).toBeUndefined();
  });

  it.each([270, 300])('warns at %i of 300, only for the network that is close', async (length) => {
    await start(length);
    expect(await screen.findByText(`Bluesky ${length}/300`)).toBeDefined();
    expect(warning()).toBe('Close to the text limit for Bluesky.');
    expect(screen.getByText(`Bluesky ${length}/300`).className).toContain('amber');
    expect(screen.getByText('Mastodon', { exact: false, selector: 'li' }).className).not.toContain(
      'amber',
    );
  });

  it('gives way to the error once the text is too long', async () => {
    await start(301);
    expect(await screen.findByText('Too long for Bluesky (301/300)')).toBeDefined();
    expect(warning()).toBeUndefined();
  });

  it('warns under a reply that is close to the limit', async () => {
    await start(5);
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    await type('Reply 1', 280);
    const line = await screen.findByText('Close to the text limit for Bluesky.');
    expect(line.closest('li')?.textContent).toContain('Reply 1');
  });
});
