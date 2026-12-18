// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useDelete } from './delete-dialog.tsx';

writeContract(() => useDelete('ws_1', 'post_1', () => undefined).mutateAsync, {
  kind: 'delete',
  input: undefined,
});

refreshContract(() => useDelete('ws_1', 'post_1', () => undefined).mutateAsync, undefined, [
  'posts',
  'ws_1',
]);
