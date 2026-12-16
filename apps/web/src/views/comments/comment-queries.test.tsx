// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useAddComment } from './comment-queries.ts';

writeContract(() => useAddComment('ws_1', 'p1').mutateAsync, {
  kind: 'create',
  input: { body: 'Looks good' },
  success: () => Response.json({ id: 'c1', parentId: null, body: 'Looks good' }, { status: 201 }),
});
