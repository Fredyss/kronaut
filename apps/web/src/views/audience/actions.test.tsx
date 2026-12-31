// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useAskForCheck, useRemove, useSetDone } from './actions.ts';
import type { AudienceComment } from './queries.ts';

const comment = { id: 'acmt_1', version: 2, state: 'new' } as AudienceComment;

const setDone = () => {
  const { mutateAsync } = useSetDone('ws_1', comment);
  return (done: boolean) => mutateAsync(done);
};
const remove = () => {
  const { mutateAsync } = useRemove('ws_1', comment.id);
  return () => mutateAsync();
};
const check = () => {
  const { mutateAsync } = useAskForCheck('ws_1', undefined);
  return () => mutateAsync();
};

writeContract(setDone, { kind: 'replace', input: true });
writeContract(remove, { kind: 'delete', input: undefined });
writeContract(check, {
  kind: 'repeatable-create',
  input: undefined,
  success: () => Response.json({ channelIds: [], reconnectIds: [] }, { status: 202 }),
});

refreshContract(setDone, true, ['audience', 'ws_1']);
refreshContract(remove, undefined, ['audience', 'ws_1']);
