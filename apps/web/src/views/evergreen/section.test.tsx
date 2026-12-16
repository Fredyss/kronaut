// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useToggle } from './section.tsx';

writeContract(() => useToggle({ workspaceId: 'ws_1', postId: 'p1' }).mutateAsync, {
  kind: 'replace',
  input: true,
});
