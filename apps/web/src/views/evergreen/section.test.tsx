// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { keysOver, lost, ok, writeContract } from '../../base/api/testing.tsx';
import { useToggle } from './section.tsx';

writeContract(() => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync, {
  kind: 'replace',
  input: true,
});

it('marks again under a new key after a lost mark and an unmark', async () => {
  const keys = await keysOver(
    () => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync,
    [
      [true, lost],
      [false, ok],
      [true, ok],
    ],
  );
  expect(new Set(keys).size).toBe(3);
});
