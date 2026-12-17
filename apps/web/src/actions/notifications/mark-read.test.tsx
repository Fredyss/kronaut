// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useMarkRead } from './mark-read.ts';

writeContract(() => useMarkRead('ws_1').mutateAsync, {
  kind: 'replace',
  input: { ids: ['n1'] },
  success: () => Response.json({ unread: 0 }),
});

refreshContract(() => useMarkRead('ws_1').mutateAsync, { ids: ['n1'] }, ['notifications', 'ws_1']);
