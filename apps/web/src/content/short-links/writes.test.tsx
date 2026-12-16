// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { keysAcrossLostAnswer } from '../../base/api/testing.tsx';
import { useSaveShortener } from './writes.ts';

afterEach(cleanup);

it('resends a shortener connect under the same key after a lost answer', async () => {
  const draft = { provider: 'dub', baseUrl: '', domain: '', apiKey: 'k' } as const;
  const keys = await keysAcrossLostAnswer(
    () => useSaveShortener('ws_1', false, () => undefined),
    draft,
  );
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});
