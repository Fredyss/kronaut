// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { writeContract } from '../../base/api/testing.tsx';
import {
  useGroupChannelSettings,
  useGroupSavedText,
  withChannelSettings,
  withSavedText,
} from './presets.ts';
import type { Group } from './queries.ts';

writeContract(() => useGroupSavedText('ws_1', 'gr_1', []).mutateAsync, {
  kind: 'replace',
  input: 'txt_1',
});
writeContract(() => useGroupChannelSettings('ws_1', 'gr_1', 'ch_1').mutateAsync, {
  kind: 'replace',
  input: { boardId: '42' },
});

it('takes only its own part from an answer that arrives late', () => {
  const group: Group = {
    id: 'gr_1',
    name: 'Team',
    channelIds: ['ch_1', 'ch_2'],
    savedTextId: 'txt_new',
    channelSettings: [{ channelId: 'ch_1', settings: { boardId: 'new' } }],
  };
  const late: Group = {
    ...group,
    savedTextId: 'txt_old',
    channelSettings: [{ channelId: 'ch_2', settings: { silent: true } }],
  };
  expect(withSavedText(group, late)).toEqual({ ...group, savedTextId: 'txt_old' });
  expect(withChannelSettings(group, late, 'ch_2')).toEqual({
    ...group,
    channelSettings: [...group.channelSettings, ...late.channelSettings],
  });
  expect(withChannelSettings(group, late, 'ch_1').channelSettings).toEqual([]);
});
