// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useCreateGroup, useGroupWrites } from './writes.ts';

const effects = { deleteTouches: [], onDeleted: () => undefined };

writeContract(() => useCreateGroup('ws_1', () => undefined).mutateAsync, {
  kind: 'create',
  input: 'Team',
});
writeContract(() => useGroupWrites('ws_1', 'gr_1', effects).rename.mutateAsync, {
  kind: 'replace',
  input: 'Team',
});
writeContract(() => useGroupWrites('ws_1', 'gr_1', effects).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});
