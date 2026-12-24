import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

const LOCK_KEY = 0x6b726f6e617574n.toString();
const INDEX = 'ix_notifications_unemailed';
const BUILD = `create index concurrently ${INDEX} on notifications (workspace_id, created_at)
  where emailed_at is null`;

let container: StartedPostgreSqlContainer;

async function beforeTheIndex(name: string): Promise<string> {
  const url = await createDatabaseIn(container, name);
  await recordThrough(url, 2);
  return url;
}

async function openSnapshot(url: string): Promise<pg.Client> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query('begin isolation level repeatable read');
  await client.query('select 1');
  return client;
}

async function interruptBuild(
  url: string,
  how: 'pg_cancel_backend' | 'pg_terminate_backend',
): Promise<void> {
  await vi.waitFor(
    async () => {
      const rows = await query(
        url,
        `select ${how}(pid) from pg_stat_activity
          where datname = current_database() and wait_event_type = 'Lock'
            and query ilike 'create index concurrently%'`,
      );
      expect(rows).toHaveLength(1);
    },
    { timeout: 10_000, interval: 50 },
  );
}

async function indexState(url: string): Promise<readonly boolean[]> {
  const rows = await query<{ valid: boolean }>(
    url,
    `select indisvalid as valid from pg_index where indexrelid = to_regclass('public.${INDEX}')`,
  );
  return rows.map((row) => row.valid);
}

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
}, 180_000);

afterAll(async () => {
  await container?.stop();
});

describe('what migrate waits for', () => {
  it('waits for an older transaction longer than the 3s lock_timeout', async () => {
    const url = await beforeTheIndex('index_waits');
    const backup = await openSnapshot(url);
    let settled = false;
    const lines: string[] = [];
    const log = (line: string) => lines.push(line);
    const pending = migrate({ connectionString: url, log }).finally(() => {
      settled = true;
    });
    pending.catch(() => {});
    try {
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      expect(settled).toBe(false);
      expect(lines.at(-1)).toMatch(
        /0003_notification_email_index; this waits for open transactions/,
      );
      await backup.query('commit');
    } finally {
      await backup.end();
    }
    expect((await pending).applied[0]).toBe('0003_notification_email_index');
    expect(await indexState(url)).toEqual([true]);
  });

  it('replaces the invalid index an interrupted build left behind', async () => {
    const url = await beforeTheIndex('index_invalid');
    const backup = await openSnapshot(url);
    const builder = new pg.Client({ connectionString: url });
    await builder.connect();
    try {
      await builder.query("set lock_timeout = '200ms'");
      await expect(builder.query(BUILD)).rejects.toThrow(/lock timeout/);
    } finally {
      await builder.end();
      await backup.end();
    }
    expect(await indexState(url)).toEqual([false]);

    expect((await migrate({ connectionString: url })).applied[0]).toBe(
      '0003_notification_email_index',
    );
    expect(await indexState(url)).toEqual([true]);
  });

  it('goes on when its own build finished but was never recorded', async () => {
    const url = await beforeTheIndex('index_unrecorded');
    await migrate({ connectionString: url });
    await query(url, 'delete from kronaut_meta.migrations where version = 3');

    expect((await migrate({ connectionString: url })).applied).toEqual([
      '0003_notification_email_index',
    ]);
    expect(await indexState(url)).toEqual([true]);
  });

  it('never drops a finished index of that name it did not start, however often it runs', async () => {
    const url = await beforeTheIndex('index_foreign');
    await query(url, `create index ${INDEX} on workspaces (name)`);
    for (let run = 0; run < 2; run++) {
      await expect(migrate({ connectionString: url })).rejects.toThrow(/already exists/);
    }
    const rows = await query<{ on: string }>(
      url,
      `select tablename as on from pg_indexes where indexname = '${INDEX}'`,
    );
    expect(rows).toEqual([{ on: 'workspaces' }]);
  });

  it('does not take a finished index for its own after its file was changed to another name', async () => {
    const url = await beforeTheIndex('index_renamed');
    await migrate({ connectionString: url });
    await query(
      url,
      `delete from kronaut_meta.migrations where version = 3;
       update kronaut_meta.index_builds set index_name = 'ix_before_the_edit' where version = 3`,
    );
    await expect(migrate({ connectionString: url })).rejects.toThrow(/already exists/);
    expect(await indexState(url)).toEqual([true]);
  });

  it('records the new name when a migration builds under another one', async () => {
    const url = await beforeTheIndex('index_name_recorded');
    await migrate({ connectionString: url });
    const forget = 'delete from kronaut_meta.migrations where version = 3';
    await query(url, `drop index ${INDEX}`);
    await query(url, "update kronaut_meta.index_builds set index_name = 'ix_before_the_edit'");
    await query(url, forget);
    await migrate({ connectionString: url });
    await query(url, forget);

    expect((await migrate({ connectionString: url })).applied).toEqual([
      '0003_notification_email_index',
    ]);
    expect(await indexState(url)).toEqual([true]);
  });

  it('never drops an index built by hand after its own build failed', async () => {
    const url = await beforeTheIndex('index_by_hand');
    const backup = await openSnapshot(url);
    try {
      const failed = expect(migrate({ connectionString: url })).rejects.toThrow(/canceling/);
      await interruptBuild(url, 'pg_cancel_backend');
      await failed;
    } finally {
      await backup.end();
    }
    expect(await indexState(url)).toEqual([false]);
    await query(url, `drop index ${INDEX}`);
    await query(url, BUILD);

    await expect(migrate({ connectionString: url })).rejects.toThrow(/already exists/);
    expect(await indexState(url)).toEqual([true]);
  });

  it('names the cause and rebuilds the index when the server ends the connection', async () => {
    const url = await beforeTheIndex('index_disconnected');
    const backup = await openSnapshot(url);
    try {
      const failed = expect(migrate({ connectionString: url })).rejects.toThrow(
        /terminating connection/,
      );
      await interruptBuild(url, 'pg_terminate_backend');
      await failed;
    } finally {
      await backup.end();
    }
    const records = 'select index_name from kronaut_meta.index_builds where version = 3';
    expect(await query(url, records)).toEqual([{ index_name: INDEX }]);

    await migrate({ connectionString: url });
    expect(await indexState(url)).toEqual([true]);
  });

  it('keeps the 3s lock_timeout for the steps after an index build', async () => {
    const url = await beforeTheIndex('index_then_table');
    const reader = new pg.Client({ connectionString: url });
    await reader.connect();
    try {
      await reader.query('begin');
      await reader.query('lock table memberships in access share mode');
      await expect(migrate({ connectionString: url })).rejects.toThrow(/lock timeout/);
    } finally {
      await reader.end();
    }
    const rows = await query<{ last: number }>(
      url,
      'select max(version) as last from kronaut_meta.migrations',
    );
    expect(rows[0]?.last).toBe(4);
  });

  it('says so when it loses the connection between two queries', async () => {
    const url = await createDatabaseIn(container, 'advisory_disconnected');
    const holder = new pg.Client({ connectionString: url });
    await holder.connect();
    try {
      await holder.query('select pg_advisory_lock($1::bigint)', [LOCK_KEY]);
      const lines: string[] = [];
      const pending = migrate({ connectionString: url, log: (line) => lines.push(line) });
      const failed = expect(pending).rejects.toThrow();
      await vi.waitFor(() => expect(lines).toHaveLength(1));
      await holder.query(`select pg_terminate_backend(pid) from pg_stat_activity
        where application_name = 'kronaut-migrate' and datname = current_database()`);
      await failed;
      expect(lines[1]).toMatch(/^lost the database connection: /);
    } finally {
      await holder.end();
    }
  });

  it('does not apply the lock_timeout to waiting for the advisory lock', async () => {
    const url = await createDatabaseIn(container, 'advisory_wait');
    const holder = new pg.Client({ connectionString: url });
    await holder.connect();
    try {
      await holder.query('select pg_advisory_lock($1::bigint)', [LOCK_KEY]);
      const lines: string[] = [];
      const pending = migrate({ connectionString: url, log: (line) => lines.push(line) });
      await new Promise((resolve) => setTimeout(resolve, 4_000));
      expect(lines).toEqual([expect.stringMatching(/another migrate run/)]);
      await holder.query('select pg_advisory_unlock($1::bigint)', [LOCK_KEY]);
      expect((await pending).applied[0]).toBe('0001_v1');
    } finally {
      await holder.end();
    }
  });
});
