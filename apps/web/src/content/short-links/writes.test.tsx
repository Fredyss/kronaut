// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  keysAcrossLostAnswer,
  ok,
  tenMinutesPass,
  writeContract,
} from '../../base/api/testing.tsx';
import { useRemoveShortener, useSaveShortener } from './writes.ts';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const draft = {
  provider: 'dub',
  baseUrl: '',
  baseUrlEdited: false,
  domain: '',
  domainEdited: false,
  apiKey: 'k',
} as const;

it('resends a shortener connect under the same key after a lost answer', async () => {
  const keys = await keysAcrossLostAnswer(
    () => useSaveShortener('ws_1', false, () => undefined),
    draft,
  );
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it('resends a shortener connect under the same key however late', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const save = () => useSaveShortener('ws_1', false, () => undefined);
  const keys = await keysAcrossLostAnswer(save, draft, ok, tenMinutesPass);
  expect(keys[1]).toBe(keys[0]);
});

it('sends the same shortener settings again under a new key ten minutes after a lost answer', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const save = () => useSaveShortener('ws_1', true, () => undefined);
  const keys = await keysAcrossLostAnswer(save, draft, ok, tenMinutesPass);
  expect(keys[1]).not.toBe(keys[0]);
});

writeContract(() => useSaveShortener('ws_1', false, () => undefined).mutateAsync, {
  kind: 'create',
  input: draft,
});
writeContract(() => useSaveShortener('ws_1', true, () => undefined).mutateAsync, {
  kind: 'replace',
  input: draft,
});
writeContract(() => useRemoveShortener('ws_1', () => undefined).mutateAsync, {
  kind: 'delete',
  input: undefined,
});
