// @vitest-environment happy-dom
import { toast } from '@kronaut/ui';
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  keysAcrossLostAnswer,
  ok,
  tenMinutesPass,
  writeContract,
} from '../../base/api/testing.tsx';
import { useFeedWrites, useSaveFeed } from './writes.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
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

it('resends a new feed under the same key however late', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const save = () => useSaveFeed('ws_1', null, () => undefined);
  const keys = await keysAcrossLostAnswer(save, feed, ok, tenMinutesPass);
  expect(keys[1]).toBe(keys[0]);
});

it('sends the same feed settings again under a new key ten minutes after a lost answer', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const save = () => useSaveFeed('ws_1', 'feed_1', () => undefined);
  const keys = await keysAcrossLostAnswer(save, feed, ok, tenMinutesPass);
  expect(keys[1]).not.toBe(keys[0]);
});

writeContract(() => useSaveFeed('ws_1', null, () => undefined).mutateAsync, {
  kind: 'create',
  input: feed,
});
writeContract(() => useSaveFeed('ws_1', 'feed_1', () => undefined).mutateAsync, {
  kind: 'replace',
  input: feed,
});
writeContract(() => useFeedWrites('ws_1', 'feed_1', () => undefined).pause.mutateAsync, {
  kind: 'replace',
  input: true,
});
writeContract(() => useFeedWrites('ws_1', 'feed_1', () => undefined).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});
