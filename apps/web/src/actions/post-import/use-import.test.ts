// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useImportRun } from './use-import.ts';

writeContract(() => useImportRun('ws_1').mutateAsync, { kind: 'create', input: [] });

refreshContract(() => useImportRun('ws_1').mutateAsync, [], ['posts', 'ws_1']);
