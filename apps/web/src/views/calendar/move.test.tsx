// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { writeContract } from '../../base/api/testing.tsx';
import { movableBy, useMove } from './move.ts';

const post = {
  id: 'p1',
  version: 3,
  scheduleMode: 'instant',
  scheduleLocal: '2027-01-05T10:00:00',
  scheduleTz: 'Europe/Vienna',
  destinations: [
    {
      id: 'd1',
      state: 'scheduled',
      scheduledAt: '2027-01-05T09:00:00.000Z',
      publishedAt: null,
    },
  ],
} as unknown as Parameters<ReturnType<typeof useMove>['send']>[0];
const target = { scheduleLocal: '2027-01-06T10:00:00', scheduleTz: 'Europe/Vienna' };

writeContract(
  () => {
    const move = useMove('ws_1', 'owner');
    return () => move.send(post, target, { back: null });
  },
  { kind: 'create', input: undefined },
);

describe('movableBy', () => {
  it.each(['owner', 'admin', 'editor'])('lets %s move a scheduled post', (role) => {
    expect(movableBy(role, post)).toBe(true);
  });

  it.each(['contributor', 'viewer', 'client'])('keeps %s from moving a post', (role) => {
    expect(movableBy(role, post)).toBe(false);
  });

  it('keeps a live post in place while its later parts are scheduled', () => {
    const destinations = post.destinations.map((d) => ({
      ...d,
      publishedAt: '2027-01-05T09:00:00.000Z',
    }));
    expect(movableBy('owner', { ...post, destinations })).toBe(false);
  });
});
