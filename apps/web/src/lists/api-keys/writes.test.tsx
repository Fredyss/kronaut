// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useRevokeApiKey } from './writes.ts';

writeContract(() => useRevokeApiKey('ws_1', 'gr_1').mutateAsync, {
  kind: 'delete',
  input: undefined,
});
