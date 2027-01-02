// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { channel, mount, warmComposer } from '../testing.tsx';

vi.mock('./editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

afterEach(cleanup);

const BLUESKY = channel('acct_bsky', 'bluesky', 'Ada on Bluesky');
const COUNTED = {
  ...BLUESKY,
  postTypes: BLUESKY.postTypes.map((type) => ({ ...type, maxHashtags: 2, maxMentions: 1 })),
};

async function write(text: string) {
  mount((call) =>
    call.path.endsWith('/channels') ? Response.json({ items: [COUNTED] }) : undefined,
  );
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: text } });
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  await screen.findByText(/^Bluesky \d+\/300$/);
}

const publish = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Publish now' });

warmComposer();

it.each([
  ['#one #two #three', 'Bluesky allows up to 2 hashtags'],
  ['@ada @bob', 'Bluesky allows up to 1 mention'],
])('says so while %s has more than the network takes', async (text, line) => {
  await write(text);
  await screen.findByText(line);
  await waitFor(() => expect(publish().disabled).toBe(true));
});

it('takes a text with as many hashtags and mentions as the network allows', async () => {
  await write('#one #two @ada');
  expect(screen.queryByText(/allows up to/)).toBeNull();
  expect(publish().disabled).toBe(false);
});
