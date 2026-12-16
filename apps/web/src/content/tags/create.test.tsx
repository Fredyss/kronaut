// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { keysAcrossLostAnswer, ok, tenMinutesPass } from '../../base/api/testing.tsx';
import { useCreateTag } from './picker.tsx';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('resends a new tag under the same key after a lost answer', async () => {
  const keys = await keysAcrossLostAnswer(() => useCreateTag('ws_1'), 'Launch');
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it('creates the same tag under a new key ten minutes after a lost answer', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const keys = await keysAcrossLostAnswer(() => useCreateTag('ws_1'), 'Launch', ok, tenMinutesPass);
  expect(keys[1]).not.toBe(keys[0]);
});
