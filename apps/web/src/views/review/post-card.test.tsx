// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { DestinationView } from './post-card.tsx';
import type { ReviewDestination } from './reviewer-queries.ts';

afterEach(cleanup);

function item(role: 'main' | 'thread' | 'comment', text: string, delayMinutes: number | null) {
  const paragraph = { type: 'paragraph', content: [{ type: 'text', text }] };
  return { role, doc: { type: 'doc', content: [paragraph] }, media: [], delayMinutes };
}

const VIDEO = {
  id: 'media_1',
  kind: 'video',
  original: 'cleared',
  width: 1080,
  height: 1920,
  altText: 'Shop tour',
  previewUrl: 'https://media.example.test/cover.webp',
  playUrl: null,
  cover: null,
} as const;

function show(destination: ReviewDestination) {
  render(
    <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
      <DestinationView outsideApproval={false} destination={destination} />
    </LocaleContext>,
  );
}

describe('what a reviewer sees of a post', () => {
  it('shows the cover of a video deleted after publishing, and the way to the post', () => {
    show({
      id: 'dst_1',
      channelName: 'Bakery',
      network: 'instagram',
      publishType: 'reel',
      state: 'published',
      scheduledAt: null,
      remoteUrl: 'https://www.instagram.com/reel/1/',
      items: [{ ...item('main', 'Sale', null), media: [VIDEO] }],
    });
    expect(screen.getByText('Video deleted after publishing')).toBeDefined();
    expect(screen.getByRole('img', { name: 'Shop tour' }).getAttribute('src')).toBe(
      VIDEO.previewUrl,
    );
    expect(document.querySelector('video')).toBeNull();
    const link = screen.getByRole('link', { name: 'View on Instagram' });
    expect(link.getAttribute('href')).toBe('https://www.instagram.com/reel/1/');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it.each([
    ['without a name', ''],
    ['called like its network', 'Instagram'],
  ])('names a channel %s by its network, once', (_, channelName) => {
    show({
      id: 'dst_1',
      channelName,
      network: 'instagram',
      publishType: 'post',
      state: 'published',
      scheduledAt: null,
      remoteUrl: null,
      items: [item('main', 'Sale', null)],
    });
    const heading = screen.getByRole('heading', { name: 'Instagram' });
    expect([...heading.children].map((part) => part.textContent)).toEqual(['', 'Instagram']);
  });

  it('names the delay beside each part that waits, and only there', () => {
    const destination: ReviewDestination = {
      id: 'dst_1',
      channelName: 'Bakery',
      network: 'bluesky',
      publishType: 'post',
      state: 'draft',
      scheduledAt: null,
      remoteUrl: null,
      items: [
        item('main', 'Sale', null),
        item('thread', 'At once', null),
        item('comment', 'L', 90),
      ],
    };
    show(destination);
    expect(screen.queryByRole('link')).toBeNull();
    const [delay, ...others] = screen.getAllByText(/after the part before$/);
    expect(others).toEqual([]);
    expect(delay?.textContent?.replace(/\s/g, ' ')).toBe('1 hr 30 min after the part before');
    expect(delay?.parentElement?.textContent).toContain('First comment');
  });

  it.each([
    ['kronaut', 'What Instagram shows of it:'],
    ['person', 'This post is published by hand in Instagram, and the cover is set there too.'],
  ] as const)(
    'shows the cover of a video that is set by %s, cut as the network cuts it',
    (setBy, note) => {
      const cover = {
        id: 'media_2',
        width: 1080,
        height: 1920,
        previewUrl: 'https://media.example.test/cover.jpg',
        use: { setBy, shows: [{ width: 9, height: 16 }] },
      };
      const video = {
        id: 'media_1',
        kind: 'video' as const,
        original: 'stored' as const,
        width: null,
        height: null,
        altText: null,
        previewUrl: null,
        playUrl: null,
        cover,
      };
      show({
        id: 'dst_1',
        channelName: 'Bakery',
        network: 'instagram',
        publishType: 'reel',
        state: 'draft',
        scheduledAt: null,
        remoteUrl: null,
        items: [{ ...item('main', 'Sale', null), media: [video] }],
      });
      expect(screen.getByText(note)).toBeDefined();
      expect(screen.getByRole('img', { name: 'Cover cut to 9:16' }).getAttribute('src')).toBe(
        cover.previewUrl,
      );
    },
  );
});
