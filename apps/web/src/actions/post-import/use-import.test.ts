// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useImportRun } from './use-import.ts';

writeContract(() => useImportRun('ws_1').mutateAsync, { kind: 'create', input: [] });
