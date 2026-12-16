// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useTagWrites } from './settings-page.tsx';

writeContract(() => useTagWrites('ws_1', 'tg_1', () => undefined).update.mutateAsync, {
  kind: 'replace',
  input: { name: 'News' },
});
writeContract(() => useTagWrites('ws_1', 'tg_1', () => undefined).remove.mutateAsync, {
  kind: 'delete',
  input: undefined,
});
