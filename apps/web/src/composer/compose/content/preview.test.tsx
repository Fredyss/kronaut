// @vitest-environment happy-dom
import { toPlainText } from '@kronaut/compose/text';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mediaOf } from '../../../records/channels/testing/post-types.ts';
import { channel, jpeg, mount, pickFiles, warmComposer } from '../testing.tsx';
import type { PostEditorProps } from './editor.tsx';

vi.mock('./editor.tsx', async () => {
  const { toDoc } = await import('../../../records/posts/doc.ts');
  return {
    default: ({ id, label, initial, onChange }: PostEditorProps) => (
      <textarea
        id={id}
        aria-label={label}
        defaultValue={initial === undefined ? '' : JSON.stringify(initial)}
        onChange={(event) => onChange(toDoc(JSON.parse(event.currentTarget.value)))}
      />
    ),
  };
});

vi.mock('../media/media.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../media/media.ts')>()),
  thumbnail: async () => 'data:image/jpeg;base64,AA==',
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const IG_ASPECT = { min: { width: 4, height: 5 }, max: { width: 191, height: 100 } };
const IG_TEXT = [{ counting: 'utf16', max: 2200 }];

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_li', 'linkedin', 'Ada on LinkedIn'),
  channel('acct_th', 'threads', 'Ada on Threads'),
  channel('acct_tg', 'telegram', 'Ada on Telegram'),
  {
    ...channel('acct_ig', 'instagram', 'Ada on Instagram'),
    handle: '@ada',
    postTypes: ['image', 'carousel'].map((id) => ({
      id,
      media: mediaOf('instagram', id),
      text: IG_TEXT,
      maxLinks: null,
      imageAspect: IG_ASPECT,
    })),
  },
];

const DECOMPOSED = 'Café opens 🎉';

const DOC = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: DECOMPOSED },
        { type: 'hardBreak' },
        { type: 'text', text: 'at nine' },
      ],
    },
    { type: 'paragraph', content: [{ type: 'text', text: 'See you' }] },
  ],
};

function start() {
  return mount((call) =>
    call.path.endsWith('/channels') ? Response.json({ items: CHANNELS }) : undefined,
  );
}

function write(doc: unknown) {
  fireEvent.change(screen.getByLabelText('Text'), { target: { value: JSON.stringify(doc) } });
}

function paragraph(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

async function select(...names: string[]) {
  await screen.findByLabelText('Text');
  for (const name of names) {
    fireEvent.click(await screen.findByRole('checkbox', { name: new RegExp(name) }));
  }
}

const card = (name: string) => screen.findByRole('article', { name });
const switchTo = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const textOf = (article: HTMLElement) => article.querySelector('p')?.textContent;

warmComposer();

describe('composer previews', () => {
  it('names a channel called after its network once, in the switch and at its text limit', async () => {
    const named = channel('acct_1', 'mastodon', 'Mastodon');
    const longer = channel('acct_2', 'mastodon', 'Studio');
    const postTypes = longer.postTypes.map((type) => ({
      ...type,
      text: [{ counting: 'graphemes', max: 900 }],
    }));
    mount((call) =>
      call.path.endsWith('/channels')
        ? Response.json({ items: [named, { ...longer, postTypes }] })
        : undefined,
    );
    await select('^Mastodon', '^Studio');
    write(paragraph('Hi'));
    expect(await screen.findByRole('button', { name: 'Studio (Mastodon)' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Mastodon' })).toBeDefined();
    expect(await screen.findByText('Studio (Mastodon) 2/900')).toBeDefined();
    expect(screen.getByText(/^Mastodon 2\//)).toBeDefined();
  });

  it('shows the published text on a short-feed, a pro-feed and a media-grid card', async () => {
    const { router, mutations } = start();
    await screen.findByLabelText('Text');
    pickFiles([jpeg('cat.jpg')]);
    await select('Ada on Bluesky', 'Ada on LinkedIn', 'Ada on Instagram');
    write(DOC);
    const bluesky = textOf(await card('Ada on Bluesky'));
    switchTo('Ada on LinkedIn (LinkedIn)');
    const linkedin = await card('Ada on LinkedIn');
    expect(within(linkedin).getByText('LinkedIn')).toBeDefined();
    const linkedinText = textOf(linkedin);
    switchTo('Ada on Instagram (Instagram)');
    const instagram = await card('Ada on Instagram');
    expect(within(instagram).getByText('@ada')).toBeDefined();
    const instagramText = textOf(instagram);
    expect(screen.getByRole('heading', { name: 'Preview' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/posts/post_1'));
    const body = mutations().find((c) => c.path === '/v1/workspaces/ws_1/posts')?.body as {
      items: { doc: Parameters<typeof toPlainText>[0] }[];
    };
    const [item] = body.items;
    if (item === undefined) throw new Error('no item');
    const published = toPlainText(item.doc);
    expect(published).toBe('Café opens 🎉\nat nine\nSee you');
    expect(bluesky).toBe(published);
    expect(linkedinText).toBe(published);
    expect(instagramText).toBe(`Ada on Instagram ${published}`);
  });

  it('shows one channel at a time and offers the switch only when there is a choice', async () => {
    start();
    await select('Ada on Bluesky');
    await card('Ada on Bluesky');
    expect(screen.queryByRole('group', { name: 'Channel in the preview' })).toBeNull();
    await select('Ada on LinkedIn');
    const switcher = screen.getByRole('group', { name: 'Channel in the preview' });
    const pressed = () =>
      within(switcher)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['true', 'false']);
    expect(screen.getAllByRole('article')).toHaveLength(1);
    switchTo('Ada on LinkedIn (LinkedIn)');
    expect(await card('Ada on LinkedIn')).toBeDefined();
    expect(pressed()).toEqual(['false', 'true']);
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('falls back to a channel that is still picked when the shown one is unpicked', async () => {
    start();
    await select('Ada on Bluesky', 'Ada on LinkedIn');
    switchTo('Ada on LinkedIn (LinkedIn)');
    await card('Ada on LinkedIn');
    await select('Ada on LinkedIn');
    expect(await card('Ada on Bluesky')).toBeDefined();
    expect(screen.queryByRole('article', { name: 'Ada on LinkedIn' })).toBeNull();
  });

  it('shows four tiles and the hidden count in a short feed', async () => {
    start();
    await select('Ada on Threads');
    write(paragraph('Cats'));
    pickFiles([1, 2, 3, 4, 5, 6].map((n) => jpeg(`cat-${n}.jpg`)));
    const threads = await card('Ada on Threads');
    await waitFor(() => expect(within(threads).getAllByRole('img')).toHaveLength(4));
    expect(within(threads).getByText('+2')).toBeDefined();
  });

  it('shows a Telegram message with its photos in one bubble', async () => {
    start();
    await select('Ada on Telegram');
    write(paragraph('Doors at nine'));
    expect(textOf(await card('Ada on Telegram'))).toBe('Doors at nine');
    pickFiles([jpeg('door.jpg'), jpeg('stage.jpg')]);
    const telegram = await card('Ada on Telegram');
    await waitFor(() => expect(within(telegram).getAllByRole('img')).toHaveLength(2));
    expect(textOf(telegram)).toBe('Doors at nine');
  });

  it('shows the replies a channel publishes under its card, and leaves out empty ones', async () => {
    start();
    await select('Ada on Bluesky', 'Ada on LinkedIn');
    write(paragraph('Main'));
    fireEvent.click(screen.getByRole('button', { name: 'Add reply' }));
    await card('Ada on Bluesky');
    const shown = () => screen.queryByText('And one more thing', { selector: 'li p' });
    expect(shown()).toBeNull();
    fireEvent.change(await screen.findByLabelText('Reply 1'), {
      target: { value: JSON.stringify(paragraph('And one more thing')) },
    });
    expect(shown()?.closest('li')?.textContent).toContain('Reply 1And one more thing');
    switchTo('Ada on LinkedIn (LinkedIn)');
    await card('Ada on LinkedIn');
    expect(shown()).toBeNull();
  });

  it('shows the first comment only under a channel that posts one', async () => {
    const comment = { text: IG_TEXT };
    const withComment = CHANNELS.map((c) =>
      c.id === 'acct_li' ? { ...c, postTypes: c.postTypes.map((t) => ({ ...t, comment })) } : c,
    );
    mount((call) =>
      call.path.endsWith('/channels') ? Response.json({ items: withComment }) : undefined,
    );
    await select('Ada on LinkedIn', 'Ada on Bluesky');
    write(paragraph('Main'));
    fireEvent.click(screen.getByRole('button', { name: 'Add first comment' }));
    fireEvent.change(await screen.findByLabelText('First comment'), {
      target: { value: JSON.stringify(paragraph('The link')) },
    });
    const shown = () => screen.queryByText('The link', { selector: 'li p' });
    await card('Ada on Bluesky');
    expect(shown()).toBeNull();
    switchTo('Ada on LinkedIn (LinkedIn)');
    await card('Ada on LinkedIn');
    expect(shown()?.closest('li')?.textContent).toContain('First commentThe link');
  });

  it('crops the first Instagram image to the allowed aspect range', async () => {
    start();
    await screen.findByLabelText('Text');
    pickFiles([jpeg('tall.jpg'), jpeg('wide.jpg')]);
    await select('Ada on Instagram');
    const instagram = await card('Ada on Instagram');
    const image = await within(instagram).findByRole('img', { name: 'Preview of image 1' });
    const box = image.parentElement as HTMLElement;
    expect(box.style.aspectRatio).toBe('1 / 1');
    Object.defineProperties(image, {
      naturalWidth: { value: 1000 },
      naturalHeight: { value: 2000 },
    });
    fireEvent.load(image);
    await waitFor(() => expect(box.style.aspectRatio).toBe('4 / 5'));
  });

  it('shows a customized channel on its own tab only', async () => {
    start();
    await select('Ada on Bluesky', 'Ada on LinkedIn');
    write(paragraph('Hello'));
    fireEvent.click(screen.getByRole('tab', { name: /Ada on Bluesky/ }));
    expect(textOf(await card('Ada on Bluesky'))).toBe('Hello');
    fireEvent.click(screen.getByRole('button', { name: 'Customize for Ada on Bluesky' }));
    write(paragraph('Short'));
    expect(textOf(await card('Ada on Bluesky'))).toBe('Short');
    expect(screen.queryByRole('article', { name: 'Ada on LinkedIn' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /All channels/ }));
    expect(textOf(await card('Ada on LinkedIn'))).toBe('Hello');
    expect(screen.queryByRole('article', { name: 'Ada on Bluesky' })).toBeNull();
  });
});
