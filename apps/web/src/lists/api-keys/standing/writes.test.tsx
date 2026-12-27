// @vitest-environment happy-dom
import { refreshContract, writeContract } from '../../../base/api/testing.tsx';
import { useGrantStanding } from './writes.ts';

writeContract(() => useGrantStanding('ws_1', () => undefined).mutateAsync, {
  kind: 'create',
  input: { channelIds: ['ch_1'], grantId: 'gr_1', windowEnd: '2027-01-01T00:00:00Z' },
});

refreshContract(
  () => useGrantStanding('ws_1', () => undefined).mutateAsync,
  { channelIds: ['ch_1'], grantId: 'gr_1', windowEnd: '2027-01-01T00:00:00Z' },
  ['standing-approvals', 'ws_1'],
);
