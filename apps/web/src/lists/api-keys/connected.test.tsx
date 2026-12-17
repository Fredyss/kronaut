// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useRevokeAgent } from './connected.ts';

writeContract(() => useRevokeAgent('ws_1', 'gr_1').mutateAsync, {
  kind: 'delete',
  input: undefined,
});
