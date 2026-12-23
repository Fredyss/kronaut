// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useGroupChannelSettings, useGroupSavedText } from './presets.ts';

writeContract(() => useGroupSavedText('ws_1', 'gr_1', []).mutateAsync, {
  kind: 'replace',
  input: 'txt_1',
});
writeContract(() => useGroupChannelSettings('ws_1', 'gr_1', 'ch_1').mutateAsync, {
  kind: 'replace',
  input: { boardId: '42' },
});
