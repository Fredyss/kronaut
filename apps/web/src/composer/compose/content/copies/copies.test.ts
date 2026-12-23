import { describe, expect, it } from 'vitest';
import { postTypesOf } from '../../../../records/channels/testing/post-types.ts';
import { EMPTY_DOC, textToParagraphs, toDoc } from '../../../../records/posts/doc.ts';
import type { Content } from '../contents.ts';
import { isBehind } from './copies.ts';

const doc = (text: string) => toDoc({ type: 'doc', content: textToParagraphs(text) });

const IMAGE = {
  id: 'image_1',
  file: null,
  facts: { size: 4, type: 'image/jpeg' },
  thumb: null,
  altText: '',
  aiGenerated: false,
};
const SHARED: Content = {
  doc: doc('Shared'),
  images: [IMAGE],
  video: null,
  replies: [{ id: 'reply_1', doc: doc('More') }],
  comment: { doc: doc('Link') },
};
const OWN: Content = { ...SHARED, doc: doc('Own') };
const [linkedin] = postTypesOf('linkedin');
const [bluesky] = postTypesOf('bluesky');

function behind(change: Partial<Content>, postType = undefined as typeof linkedin) {
  const contents = { base: { ...SHARED, ...change }, customized: new Map([['acct_1', OWN]]) };
  return isBehind(contents, { channelId: 'acct_1', seen: SHARED, postType });
}

describe('a copy behind the shared content', () => {
  it.each<[string, Partial<Content>]>([
    ['the text', { doc: doc('Changed') }],
    ['an image', { images: [] }],
    ['an alt text', { images: [{ ...IMAGE, altText: 'A cat' }] }],
    ['a video', { images: [], video: { id: 'video_1', altText: '' } }],
    ['a reply', { replies: [{ id: 'reply_1', doc: doc('Even more') }] }],
    ['the first comment', { comment: { doc: doc('Other link') } }],
  ])('is behind after a change to %s', (_, change) => {
    expect(behind(change)).toBe(true);
  });

  it.each<[string, Partial<Content>]>([
    ['nothing changed', {}],
    ['only a thumbnail arrived', { images: [{ ...IMAGE, thumb: 'data:,1' }] }],
    [
      'a reply was added but is still empty',
      {
        replies: [...SHARED.replies, { id: 'reply_2', doc: EMPTY_DOC }],
      },
    ],
    ['the shared content became the same as the copy', OWN],
  ])('is not behind when %s', (_, change) => {
    expect(behind(change)).toBe(false);
  });

  it('ignores replies and comments its channel never publishes', () => {
    const change = { replies: [], comment: null };
    expect(behind(change, linkedin)).toBe(false);
    expect(behind({ replies: [] }, bluesky)).toBe(true);
    expect(behind({ comment: null }, bluesky)).toBe(false);
  });
});
