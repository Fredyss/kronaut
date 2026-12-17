// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { keysAcrossLostAnswer, writeContract } from '../../base/api/testing.tsx';
import { useCreateSavedText, useSavedTextWrites } from './writes.ts';

afterEach(cleanup);

it('resends a new saved text under the same key after a lost answer', async () => {
  const text = { name: 'Sign-off', doc: { type: 'doc', content: [] } };
  const keys = await keysAcrossLostAnswer(() => useCreateSavedText('ws_1', () => undefined), text);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

writeContract(() => useCreateSavedText('ws_1', () => undefined).mutateAsync, {
  kind: 'create',
  input: { name: 'Sign-off', doc: { type: 'doc', content: [] } },
});
writeContract(() => useSavedTextWrites('ws_1', 'st_1', () => undefined).update.mutateAsync, {
  kind: 'replace',
  input: { name: 'Sign-off', doc: { type: 'doc', content: [] } },
});
writeContract(() => useSavedTextWrites('ws_1', 'st_1', () => undefined).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});
