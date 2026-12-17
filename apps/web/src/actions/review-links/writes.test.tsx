// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useRevokeReviewLink } from './writes.ts';

writeContract(() => useRevokeReviewLink('ws_1').mutateAsync, {
  kind: 'delete',
  input: 'rl_1',
});
