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

const LINKEDIN = channel('acct_li', 'linkedin', 'Ada on LinkedIn');
const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_masto', 'mastodon', 'Ada on Mastodon'),
  {
    ...LINKEDIN,
    postTypes: LINKEDIN.postTypes.map((type) => ({
      ...type,
      comment: { text: [{ counting: 'graphemes', max: 100 }] },
    })),
  },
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

  it('names the reply or the comment that is close to the limit', async () => {
    await start(5);
    fireEvent.click(screen.getByRole('checkbox', { name: /Ada on LinkedIn/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add first comment' }));
    await type('Reply 1', 5);
    await type('Reply 2', 280);
    await type('First comment', 95);
    const reply = await screen.findByText('Reply 2 is close to the text limit for Bluesky.');
    expect(reply.closest('li')?.textContent).toContain('Remove');
    expect(
      screen.getByText('The first comment is close to the text limit for LinkedIn.'),
    ).toBeDefined();
    expect(screen.queryByText(/^Reply 1 is close/)).toBeNull();
    expect(warning()).toBeUndefined();
  });
});
