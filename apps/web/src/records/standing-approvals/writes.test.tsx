// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useRevokeStanding } from './writes.ts';

writeContract(() => useRevokeStanding('ws_1').mutateAsync, {
  kind: 'delete',
  input: 'sa_1',
});
