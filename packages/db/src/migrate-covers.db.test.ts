import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

let container: StartedPostgreSqlContainer;

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
});

afterAll(async () => {
  await container?.stop();
});

async function restoredAfterUpgrade(name: string, reason: string | null): Promise<unknown> {
  const url = await createDatabaseIn(container, name);
  await recordThrough(url, 93);
  await query(
    url,
    `insert into instance_state (instance_id, publishing_paused, paused_reason)
       values (gen_random_uuid(), ${reason !== null}, ${reason === null ? 'null' : `'${reason}'`})`,
  );
  await migrate({ connectionString: url });
  return query(url, 'select restored_at is not null as restored from instance_state');
}

it('counts a database still in restore quarantine as restored', async () => {
  expect(await restoredAfterUpgrade('quarantined', 'restore_quarantine')).toEqual([
    { restored: true },
  ]);
});

it.each([null, 'operator', 'instance_id_mismatch'])(
  'leaves a database paused by %s as never restored',
  async (reason) => {
    expect(await restoredAfterUpgrade(`other_${reason}`, reason)).toEqual([{ restored: false }]);
  },
);
