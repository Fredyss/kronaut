// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { workspaceExportsKey } from './exports.ts';
import { useDeleteExport, useMakeExport } from './writes.ts';

writeContract(() => useMakeExport('ws_1').mutateAsync, {
  kind: 'repeatable-create',
  input: undefined,
});
refreshContract(() => useMakeExport('ws_1').mutateAsync, undefined, workspaceExportsKey('ws_1'));

writeContract(() => useDeleteExport('ws_1').mutateAsync, { kind: 'delete', input: 'wexp_1' });
refreshContract(() => useDeleteExport('ws_1').mutateAsync, 'wexp_1', workspaceExportsKey('ws_1'));
