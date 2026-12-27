import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createTestUser } from '../../base/http/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { restoreComplete } from './instance.ts';
import { insertOptIn } from './testing.ts';

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
const logger = pino({ level: 'silent' });

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  await db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
});

afterAll(async () => {
  await Promise.all([db?.destroy(), owner?.destroy(), operator?.destroy()]);
  await test?.stop();
});

it('turns the assistant off everywhere, for an opt-in still being written too', async () => {
  const userId = await createTestUser(db, 'opted');
  const workspace = (slug: string) =>
    db.withActor({ kind: 'user', id: userId }, async (trx) => {
      const made = await sql<{ workspace_id: string }>`
        select workspace_id from provision_organization('Org', 'Workspace', ${slug}, 'UTC')
      `.execute(trx);
      return made.rows[0]?.workspace_id ?? '';
    });
  const [first, second] = [await workspace('opted-one'), await workspace('opted-two')];
  await db.withTenant(first, { kind: 'user', id: userId }, (trx) =>
    insertOptIn(trx, { workspaceId: first, userId }),
  );
  await whileHeld(
    owner,
    (trx) =>
      sql`insert into assistant_settings (workspace_id, company, data_version, enabled_by_user_id, enabled_at)
          values (${second}, 'anthropic', 1, ${userId}, now())`.execute(trx),
    async () => {
      await restoreComplete({ db: operator, logger });
      return new Response();
    },
  );
  const left = await owner.withActor({ kind: 'cli' }, (trx) =>
    trx.selectFrom('assistant_settings').select('workspace_id').execute(),
  );
  expect(left).toEqual([]);
});
