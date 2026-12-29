// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useConfirmEndpoint, useEndpointWrites, useSaveEndpoint } from './writes.ts';

const callbacks = { onDeleted: () => undefined, onRevealed: () => undefined };

writeContract(() => useSaveEndpoint('ws_1', 'wh_1', () => undefined).mutateAsync, {
  kind: 'replace',
  input: { url: 'https://a.test/hook', events: [] },
});
writeContract(() => useEndpointWrites('ws_1', 'wh_1', callbacks).toggle.mutateAsync, {
  kind: 'replace',
  input: false,
});
writeContract(() => useEndpointWrites('ws_1', 'wh_1', callbacks).test.mutateAsync, {
  kind: 'repeatable-create',
  input: undefined,
});
writeContract(() => useEndpointWrites('ws_1', 'wh_1', callbacks).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});
writeContract(() => useConfirmEndpoint('ws_1', 'wh_1').mutateAsync, {
  kind: 'replace',
  input: undefined,
});
