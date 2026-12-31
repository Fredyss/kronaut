import { type ChainLink, isProviderFailure, type MediaRef, type PublishItem } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { itemPath, sendKey } from './items.ts';

const main: ChainLink = { position: 0, role: 'main', remoteId: '18000000000000009' };
const image: MediaRef = {
  id: 'm1',
  sha256: 'a'.repeat(64),
  mime: 'image/png',
  bytes: 3,
  aiGenerated: false,
};
const comment: PublishItem = { position: 1, role: 'comment', text: 'Prvý komentár', media: [] };

function codeOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (isProviderFailure(error) && error.error.kind === 'permanent') return error.error.code;
    throw error;
  }
  return undefined;
}

describe('itemPath comments', () => {
  it('returns the main link for a comment and refuses what a comment cannot carry', () => {
    expect(itemPath({ items: [comment], chain: [main] }, { comments: true })).toEqual({
      kind: 'comment',
      item: comment,
      main,
    });
    const cases: readonly [PublishItem, readonly ChainLink[], string][] = [
      [comment, [], 'comment_parent_missing'],
      [comment, [{ ...main, remoteId: '' }], 'comment_parent_missing'],
      [{ ...comment, media: [image] }, [main], 'comment_media_unsupported'],
      [{ ...comment, text: '  ' }, [main], 'text_empty'],
    ];
    for (const [item, chain, code] of cases)
      expect(codeOf(() => itemPath({ items: [item], chain }, { comments: true }))).toBe(code);
    expect(codeOf(() => itemPath({ items: [comment], chain: [main] }))).toBe('comment_unsupported');
  });
});

describe('sendKey', () => {
  const post: PublishItem = { position: 0, role: 'main', text: 'Ahoj', media: [image] };
  const send = { destinationId: 'dest-1', settings: { silent: false }, items: [post] };
  const reply: PublishItem = { position: 1, role: 'thread', text: 'Ahoj', media: [] };

  it('stays the same for the same send', () => {
    const later = { ...post, language: 'sk', media: [{ ...image, id: 'm2', bytes: 4 }] };
    expect(sendKey({ ...send, items: [later] })).toBe(sendKey(send));
  });

  it.each([
    ['another destination', { ...send, destinationId: 'dest-2' }],
    ['another setting', { ...send, settings: { silent: true } }],
    ['another text', { ...send, items: [{ ...post, text: 'Ahojte' }] }],
    ['another file', { ...send, items: [{ ...post, media: [{ ...image, sha256: 'b' }] }] }],
    ['another alt text', { ...send, items: [{ ...post, media: [{ ...image, altText: 'Pes' }] }] }],
    ['no file', { ...send, items: [{ ...post, media: [] }] }],
  ])('differs for %s', (_, other) => {
    expect(sendKey(other)).not.toBe(sendKey(send));
  });

  it('differs for a reply to another post and for another part with the same text', () => {
    const first = { ...send, items: [reply], chain: [main] };
    const others = [
      { ...first, chain: [{ ...main, remoteId: '18000000000000010' }] },
      { ...first, items: [{ ...reply, position: 2 }] },
    ];
    for (const other of others) expect(sendKey(other)).not.toBe(sendKey(first));
  });
});
