import type { Database } from '@kronaut/db';
import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { finalize } from './finalize.ts';

type Args = Parameters<typeof finalize>;

function failing(times: number, message: string) {
  let calls = 0;
  const withTenant: Database['withTenant'] = async () => {
    calls += 1;
    if (calls <= times) throw new Error(message);
    return undefined as never;
  };
  const deps = { db: { withTenant }, logger: pino({ level: 'silent' }) } as unknown as Args[0];
  const claimed = { job: { id: 'd', workspaceId: 'w' } } as Args[1];
  return { run: () => finalize(deps, claimed, {} as Args[2]), calls: () => calls };
}

const EXPIRED = 'timeout exceeded when trying to connect';

describe('finalize', () => {
  it('tries again when the wait for a connection expires, three times at most', async () => {
    const passing = failing(2, EXPIRED);
    await passing.run();
    expect(passing.calls()).toBe(3);
    const stuck = failing(9, EXPIRED);
    await expect(stuck.run()).rejects.toThrow(EXPIRED);
    expect(stuck.calls()).toBe(3);
  });

  it('does not repeat an unknown failure', async () => {
    const broken = failing(1, 'other');
    await expect(broken.run()).rejects.toThrow('other');
    expect(broken.calls()).toBe(1);
  });
});
