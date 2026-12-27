import { describe, expect, it } from 'vitest';
import { createTurns } from './turns.ts';

const BUSY = { code: 'unavailable' };

function held() {
  let release = () => {};
  const task = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { task: () => task, release };
}

describe('createTurns', () => {
  it('refuses past either limit and takes work again once a turn ends', async () => {
    const turns = createTurns({ total: 3, perWorkspace: 2 });
    const [first, second, third] = [held(), held(), held()];
    const running = [turns('a', first.task), turns('a', second.task)];
    await expect(turns('a', async () => 1)).rejects.toMatchObject(BUSY);
    running.push(turns('b', third.task));
    await expect(turns('b', async () => 1)).rejects.toMatchObject(BUSY);
    first.release();
    await running[0];
    expect(await turns('a', async () => 1)).toBe(1);
    second.release();
    third.release();
    await Promise.all(running);
  });

  it('gives the turn back when the work fails', async () => {
    const turns = createTurns({ total: 1, perWorkspace: 1 });
    await expect(turns('a', () => Promise.reject(new Error('no')))).rejects.toThrow('no');
    expect(await turns('a', async () => 1)).toBe(1);
  });
});
