// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useDelete } from './delete-dialog.tsx';

writeContract(() => useDelete('ws_1', 'post_1', () => undefined).mutateAsync, {
  kind: 'delete',
  input: undefined,
});
