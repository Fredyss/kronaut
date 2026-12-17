// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSave } from './queue-editor.tsx';

const channel = { id: 'ch_1' } as Parameters<typeof useSave>[0]['channel'];
const props = { workspaceId: 'ws_1', channel, onClose: () => undefined };

writeContract(() => useSave(props).mutateAsync, {
  kind: 'replace',
  input: { timezone: 'Europe/Vienna', slots: [{ weekday: 1, time: '09:00' }] },
});
