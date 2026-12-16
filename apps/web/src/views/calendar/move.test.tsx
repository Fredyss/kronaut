// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useMove } from './move.ts';

const post = {
  id: 'p1',
  version: 3,
  scheduleMode: 'instant',
  scheduleLocal: '2027-01-05T10:00:00',
  scheduleTz: 'Europe/Vienna',
  destinations: [{ id: 'd1', state: 'scheduled', scheduledAt: '2027-01-05T09:00:00.000Z' }],
} as unknown as Parameters<ReturnType<typeof useMove>['send']>[0];
const target = { scheduleLocal: '2027-01-06T10:00:00', scheduleTz: 'Europe/Vienna' };

writeContract(
  () => {
    const move = useMove('ws_1');
    return () => move.send(post, target, { back: null });
  },
  { kind: 'create', input: undefined },
);
