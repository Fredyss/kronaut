import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough, runScript } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

let container: StartedPostgreSqlContainer;

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
});

afterAll(async () => {
  await container?.stop();
});

describe('the broker role migration', () => {
  it('upgrades an instance restored from a backup, where everyone may create temporary tables', async () => {
    const url = await createDatabaseIn(container, 'restored');
    await recordThrough(url, 66);
    await query(url, 'grant temporary on database restored to public');
    await migrate({ connectionString: url });
    expect(
      await query(
        url,
        `select has_database_privilege('kronaut_broker', 'restored', 'temporary') as broker,
                has_database_privilege('kronaut_app', 'restored', 'temporary') as app`,
      ),
    ).toEqual([{ broker: false, app: false }]);
  });
  it('fails TEN-04 for a role that reaches the broker role through its login', async () => {
    const url = await createDatabaseIn(container, 'indirect');
    await migrate({ connectionString: url });
    await query(
      url,
      `create role kronaut_broker_login login in role kronaut_broker;
       create role friend; grant kronaut_broker_login to friend`,
    );
    await expect(runScript(url, 'privileges.sql')).rejects.toThrow(
      'TEN-04 only its own login is a member of the broker role, not friend',
    );
    await query(url, 'drop role friend');
    await runScript(url, 'privileges.sql');
  });
});
