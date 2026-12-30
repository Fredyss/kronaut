import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { sweepCron, visitWorkspaces } from './workspace-sweep.ts';

let test: TestDatabase;
let db: Database;
let owner: Database;
let open: string[];
let closed: string;
const lines: string[] = [];
const logger = pino({}, { write: (line: string) => lines.push(line) });

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  owner = createDatabase({ connectionString: test.ownerUrl });
  const userId = await createTestUser(db, 'sweeper');
  const ids: string[] = [];
  for (const slug of ['one', 'two', 'three']) {
    ids.push(await provisionTestWorkspace(db, userId, slug));
  }
  const [first = '', second = '', third = ''] = ids.sort();
  open = [first, third];
  closed = second;
  await owner.withActor({ kind: 'cli' }, (trx) =>
    sql`update workspaces set deletion_requested_at = now() where id = ${closed}`.execute(trx),
  );
});

afterAll(async () => {
  await db?.destroy();
  await owner?.destroy();
  await test?.stop();
});

async function visited(mode: 'skip' | 'visit', stopAt?: string): Promise<string[]> {
  const seen: string[] = [];
  await visitWorkspaces({ db, logger }, { task: 'test', closed: mode }, async (id) => {
    seen.push(id);
    return id === stopAt ? 'stop' : undefined;
  });
  return seen;
}

describe('going through the workspaces', () => {
  it('leaves a closed one out where the work is new, and visits it where it cleans up', async () => {
    expect(await visited('skip')).toEqual(open);
    expect((await visited('visit')).sort()).toEqual([...open, closed].sort());
  });

  it('ends when a visit says so', async () => {
    expect(await visited('visit', open[0])).toEqual([open[0]]);
  });

  it('goes on after a workspace that fails, and the run then counts as failed', async () => {
    const counts = { seen: 0, failed: 0 };
    const run = sweepCron({ db, logger }, { task: 'test', closed: 'visit' }, counts, async (id) => {
      if (id === open[0]) {
        counts.failed++;
        throw new Error('broken workspace');
      }
      counts.seen++;
    });
    await expect(run).rejects.toThrow('{"seen":2,"failed":2}');
    expect(lines.join()).toContain('broken workspace');
  });
});
