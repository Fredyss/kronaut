import { describe, expect, it } from 'vitest';
import { createSlotQueue } from './slot-queue.ts';

const SLOT = { workspaceId: 'w', actorKey: 'user:u', key: 'key-0001' };

function held() {
  let release = () => {};
  const task = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { task: () => task, release };
}

describe('createSlotQueue', () => {
  it('runs one key in order and other keys, actors and workspaces beside it', async () => {
    const queue = createSlotQueue();
    const first = held();
    const started: string[] = [];
    const start = (name: string) => async () => {
      started.push(name);
    };
    const running = queue(SLOT, first.task);
    const second = queue(SLOT, start('second'));
    const third = queue(SLOT, start('third'));
    await queue({ ...SLOT, key: 'key-0002' }, start('key'));
    await queue({ ...SLOT, actorKey: 'grant:u' }, start('actor'));
    await queue({ ...SLOT, workspaceId: 'x' }, start('workspace'));
    expect(started).toEqual(['key', 'actor', 'workspace']);
    first.release();
    await Promise.all([running, second, third]);
    expect(started.slice(3)).toEqual(['second', 'third']);
  });

  it('runs the next request after a failed one', async () => {
    const queue = createSlotQueue();
    const failed = queue(SLOT, () => Promise.reject(new Error('no')));
    const next = queue(SLOT, async () => 'ran');
    await expect(failed).rejects.toThrow('no');
    expect(await next).toBe('ran');
  });

  it('refuses past the waiting limit and takes requests again once the line is empty', async () => {
    const queue = createSlotQueue(1);
    const first = held();
    const running = queue(SLOT, first.task);
    const waiting = queue(SLOT, async () => 'waited');
    await expect(queue(SLOT, async () => 1)).rejects.toMatchObject({ code: 'conflict' });
    first.release();
    await running;
    expect(await waiting).toBe('waited');
    expect(await queue(SLOT, async () => 1)).toBe(1);
  });
});
