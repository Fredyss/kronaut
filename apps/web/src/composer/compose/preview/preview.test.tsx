// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../../base/locale/context.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { toDoc } from '../../../records/posts/doc.ts';
import { channel } from '../testing.tsx';
import Previews, { type PreviewTarget } from './preview.tsx';

afterEach(cleanup);

const doc = toDoc({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Opening night' }] }],
});

function show(preview: Channel['preview'], patch: Partial<PreviewTarget> = {}) {
  const target = {
    channel: { ...channel('acct_1', 'instagram', 'Ada'), preview } as unknown as Channel,
    doc,
    images: [],
    video: 'blob:clip',
    publishType: 'video',
    ...patch,
  };
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <Previews targets={[target]} empty={<p>Nothing yet</p>} />
    </LocaleContext.Provider>,
  );
}

const video = () =>
  within(screen.getByRole('article', { name: 'Ada' })).getByLabelText('Video preview');

describe('network previews', () => {
  it.each(['short-feed', 'pro-feed', 'media-grid', 'vertical-video', 'chat'] as const)(
    'shows the text and the video on a %s card',
    (preview) => {
      show(preview, { poster: 'blob:cover' });
      expect(screen.getByRole('article', { name: 'Ada' }).textContent).toContain('Opening night');
      expect(video().getAttribute('src')).toBe('blob:clip');
      expect(video().getAttribute('poster')).toBe('blob:cover');
    },
  );

  it('shows a reel upright, not as the feed card of its network', () => {
    show('media-grid', { publishType: 'reel' });
    expect(screen.getByRole('article', { name: 'Ada' }).className).toContain('aspect-9/16');
    expect(video()).toBeDefined();
  });

  it('shows the images of a chat message', () => {
    const images = [1, 2].map((n) => ({ id: `${n}`, thumb: `data:,${n}`, altText: `Cat ${n}` }));
    show('chat', { video: null, images });
    expect(screen.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      'Cat 1',
      'Cat 2',
    ]);
  });

  it('lists what follows the post in order, without the empty ones', () => {
    show('media-grid', {
      replies: [
        { label: 'Reply 1', text: 'More', delayMinutes: null },
        { label: 'Reply 2', text: ' ', delayMinutes: null },
        { label: 'First comment', text: 'Link', delayMinutes: 30 },
      ],
    });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Reply 1More'),
      expect.stringMatching(/First comment30\smin after the part beforeLink/),
    ]);
  });

  it('says there is nothing to show when the network has no card', () => {
    show('article');
    expect(screen.getByText('Nothing yet')).toBeDefined();
    expect(screen.queryByRole('article')).toBeNull();
  });
});
