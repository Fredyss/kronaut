// @vitest-environment happy-dom
import { toast } from '@kronaut/ui';
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { keysAcrossLostAnswer } from '../../base/api/testing.tsx';
import { useSaveFeed } from './writes.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const feed = {
  url: 'https://a.test/feed',
  name: 'A',
  channelIds: ['c1'],
  mode: 'draft',
  template: '{title}',
} as const;

it('resends a new feed under the same key after a lost answer', async () => {
  const keys = await keysAcrossLostAnswer(() => useSaveFeed('ws_1', null, () => undefined), feed);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it('leaves a refused save to the dialog, without a toast', async () => {
  const refused = () =>
    Response.json({ error: { code: 'rss_feed_limit', message: '' } }, { status: 422 });
  const save = () => useSaveFeed('ws_1', null, () => undefined);
  await expect(keysAcrossLostAnswer(save, feed, refused)).rejects.toThrow();
  expect(toast).not.toHaveBeenCalled();
});
