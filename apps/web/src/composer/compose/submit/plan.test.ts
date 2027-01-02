import { describe, expect, it } from 'vitest';
import type { Channel } from '../../../records/channels/queries.ts';
import { postTypesOf } from '../../../records/channels/testing/post-types.ts';
import { textToParagraphs, toDoc } from '../../../records/posts/doc.ts';
import type { Destination } from '../../../records/posts/queries.ts';
import { type Content, type Contents, EMPTY_CONTENTS } from '../content/contents.ts';
import type { ContentsState } from '../content/use-contents.ts';
import { emptyProblem, settingProblem, toPlan } from './plan.ts';

const CHANNEL = {
  id: 'acct_ig',
  provider: 'instagram',
  status: 'active',
  postTypes: postTypesOf('instagram'),
} as unknown as Channel;
const STORED = {
  accountId: 'acct_ig',
  publishType: 'image',
  settings: { shareToFeed: true },
  deliveryMode: 'reminder',
} as unknown as Destination;

function destination(images: number) {
  const facts = Array.from({ length: images }, () => ({ size: 1, type: 'image/jpeg' }));
  const state = {
    contents: EMPTY_CONTENTS satisfies Contents,
    skipped: new Set<string>(),
    settingsOf: () => undefined,
    mediaFor: () => ({ images: facts, video: false }),
  } as unknown as ContentsState;
  return toPlan([CHANNEL], state, new Set([CHANNEL.id]), [STORED]).destinations[0];
}

describe('toPlan', () => {
  it('keeps settings and delivery mode on the same publish type', () => {
    expect(destination(1)).toEqual({
      accountId: 'acct_ig',
      publishType: 'image',
      variant: null,
      settings: { shareToFeed: true },
      deliveryMode: 'reminder',
    });
  });

  it('drops settings but keeps a reminder when the media changes the type', () => {
    expect(destination(2)).toEqual({
      accountId: 'acct_ig',
      publishType: 'carousel',
      variant: null,
      deliveryMode: 'reminder',
    });
  });
});

describe('settingProblem', () => {
  it.each([
    ['Ada', 'Add a YouTube title for Ada.'],
    ['YouTube', 'Add a YouTube title.'],
  ])('asks for the missing title of the channel %s', (displayName, text) => {
    const channel = { ...CHANNEL, provider: 'youtube', displayName } as Channel;
    expect(settingProblem({ channel, field: 'title' })).toBe(text);
  });

  it.each([
    ['Ada', 'Choose a Pinterest board for Ada.'],
    ['Pinterest', 'Choose a Pinterest board.'],
  ])('asks for the missing board of the channel %s', (displayName, text) => {
    const channel = { ...CHANNEL, provider: 'pinterest', displayName } as Channel;
    expect(settingProblem({ channel, field: 'boardId' })).toBe(text);
  });
});

describe('emptyProblem', () => {
  it('finds delays over 24 hours in shared content that no channel uses', () => {
    const doc = toDoc({ type: 'doc', content: textToParagraphs('Text') });
    const own: Content = { ...EMPTY_CONTENTS.base, doc };
    const shared: Content = {
      ...own,
      replies: [{ id: 'reply_1', doc, delayMinutes: 1440 }],
      comment: { doc, delayMinutes: 1 },
    };
    const plan: Parameters<typeof emptyProblem>[0] = {
      usesDefault: false,
      variants: [{ channel: CHANNEL, content: own }],
      destinations: [{ accountId: CHANNEL.id, publishType: 'image', variant: 0 }],
    };

    expect(emptyProblem(plan, own)).toBeNull();
    expect(emptyProblem(plan, shared)).toContain('more than 24 hours');
  });
});
