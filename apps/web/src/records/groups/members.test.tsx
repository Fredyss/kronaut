// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useGroupMember } from './members.ts';

writeContract(() => useGroupMember('ws_1', []).mutateAsync, {
  kind: 'replace',
  input: { groupId: 'gr_1', channelId: 'ch_1', member: true },
});
