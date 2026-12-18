// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useResolve } from './actions.ts';
import type { NeedsActionItem } from './queries.ts';

const item = {
  postId: 'p1',
  destinationId: 'd1',
  version: 3,
  state: 'failed',
} as NeedsActionItem;

const attempt = (kind: 'mark' | 'send' | 'cancel') => () => {
  const { run } = useResolve('ws_1', item);
  return () => run({ kind, acknowledge: false });
};

writeContract(attempt('mark'), { kind: 'create', input: undefined });
writeContract(attempt('send'), { kind: 'create', input: undefined });
writeContract(attempt('cancel'), { kind: 'create', input: undefined });

refreshContract(attempt('mark'), undefined, ['needs-action', 'ws_1']);
refreshContract(attempt('send'), undefined, ['needs-action', 'ws_1']);
refreshContract(attempt('cancel'), undefined, ['needs-action', 'ws_1']);
