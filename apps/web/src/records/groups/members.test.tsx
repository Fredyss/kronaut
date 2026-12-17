// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { keysOver, lost, ok, writeContract } from '../../base/api/testing.tsx';
import { useGroupMember } from './members.ts';

writeContract(() => useGroupMember('ws_1', []).mutateAsync, {
  kind: 'replace',
  input: { groupId: 'gr_1', channelId: 'ch_1', member: true },
});

it('removes a channel under a new key after an add whose answer was lost', async () => {
  const add = { groupId: 'gr_1', channelId: 'ch_1', member: true };
  const remove = { ...add, member: false };
  const keys = await keysOver(
    () => useGroupMember('ws_1', []).mutateAsync,
    [
      [add, lost],
      [remove, ok],
    ],
  );
  expect(keys[1]).not.toBe(keys[0]);
});
