// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { keysAcrossLostAnswer } from '../../base/api/testing.tsx';
import { useCreateTag } from './picker.tsx';

afterEach(cleanup);

it('resends a new tag under the same key after a lost answer', async () => {
  const keys = await keysAcrossLostAnswer(() => useCreateTag('ws_1'), 'Launch');
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});
