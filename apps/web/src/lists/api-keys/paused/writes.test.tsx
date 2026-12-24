// @vitest-environment happy-dom
import { writeContract } from '../../../base/api/testing.tsx';
import { useConfirmPaused } from './writes.ts';

writeContract(() => useConfirmPaused('ws_1', { kind: 'key', id: 'gr_1' }).mutateAsync, {
  kind: 'replace',
  input: undefined,
});
