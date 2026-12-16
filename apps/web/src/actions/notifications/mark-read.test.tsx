// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useMarkRead } from './mark-read.ts';

writeContract(() => useMarkRead('ws_1').mutateAsync, {
  kind: 'replace',
  input: { ids: ['n1'] },
  success: () => Response.json({ unread: 0 }),
});
