// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { keysAcrossLostAnswer } from '../../base/api/testing.tsx';
import { useSaveFeed } from './writes.ts';

afterEach(cleanup);

it('resends a new feed under the same key after a lost answer', async () => {
  const feed = {
    url: 'https://a.test/feed',
    name: 'A',
    channelIds: ['c1'],
    mode: 'draft',
    template: '{title}',
  } as const;
  const keys = await keysAcrossLostAnswer(() => useSaveFeed('ws_1', null, () => undefined), feed);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});
