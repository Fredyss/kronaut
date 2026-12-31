import { randomUUID } from 'node:crypto';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

const ORGANIZATION = '01900000-0000-7000-8000-000000000aa1';
const workspace = (n: number) => `01900000-0000-7000-8000-000000000ab${n}`;
const asset = (n: number) => `01900000-0000-7000-8000-000000000ac${n}`;
const EARLIER = '2026-12-01T00:00:00Z';

let container: StartedPostgreSqlContainer;
let url: string;

const workspaces = (count: number) =>
  Array.from(
    { length: count },
    (_, n) => `insert into workspaces (id, organization_id, name, slug, timezone)
                 values ('${workspace(n)}', '${ORGANIZATION}', 'W${n}', 'w${n}', 'UTC');`,
  ).join('\n');

const video = (n: number, columns = '', values = '') => `
  insert into media_assets (workspace_id, id, kind, state, storage_key, sha256, mime, bytes${columns})
    values ('${workspace(0)}', '${asset(n)}', 'video', 'ready', repeat('${n}', 64),
            sha256('${n}'), 'video/mp4', 64${values});`;

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
});

// Two videos from before the migration, one of them cleared.
beforeEach(async () => {
  url = await createDatabaseIn(container, `clearing_${randomUUID()}`);
  await recordThrough(url, 100);
  await query(
    url,
    `insert into organizations (id, name) values ('${ORGANIZATION}', 'O');
     ${workspaces(3)} ${video(1)} ${video(2, ', original_purged_at', `, '${EARLIER}'`)}
     insert into instance_state (instance_id) values (gen_random_uuid());`,
  );
  await migrate({ connectionString: url });
});

afterAll(async () => {
  await container?.stop();
});

const refused = (statement: string) => expect(query(url, statement)).rejects;
const rowOf = async (n: number) => {
  const [row] = await query(
    url,
    `select original_purged_at as begun, original_removed_at as ended, kept_at, free_since
       from media_assets where id = '${asset(n)}'`,
  );
  return row;
};

describe('the migration of clearing videos', () => {
  it('turns it on nowhere, and changes no video', async () => {
    expect(await query(url, 'select * from workspace_media_settings')).toEqual([]);
    const none = { begun: null, ended: null, kept_at: null, free_since: null };
    expect(await rowOf(1)).toEqual(none);
    expect(await rowOf(2)).toEqual({ ...none, begun: new Date(EARLIER) });
  });

  it('takes from 1 to 365 days, or none', async () => {
    const insert = (days: number | null) =>
      `insert into workspace_media_settings (workspace_id, clear_after_days)
         values ('${workspace(2)}', ${days})
       on conflict (workspace_id) do update set clear_after_days = excluded.clear_after_days`;
    for (const days of [0, 366]) await refused(insert(days)).toThrow(/clear_after_days_check/);
    for (const days of [1, 365, null]) await query(url, insert(days));
  });

  it('pauses only what is on', async () => {
    const pause = `update workspace_media_settings set paused_at = now()
                    where workspace_id = '${workspace(2)}'`;
    await query(
      url,
      `insert into workspace_media_settings (workspace_id) values ('${workspace(2)}')`,
    );
    await refused(pause).toThrow(/workspace_media_settings_check/);
  });
});

describe('marking a restore', () => {
  it('stops clearing until it is confirmed, and ends no deletion that had only begun', async () => {
    await query(
      url,
      `insert into workspace_media_settings (workspace_id, clear_after_days, paused_at) values
         ('${workspace(0)}', 30, null), ('${workspace(1)}', 30, '${EARLIER}'),
         ('${workspace(2)}', null, null);
       ${video(3, ', original_purged_at, original_removed_at', `, now(), '${EARLIER}'`)}`,
    );
    await query(url, 'select instance_mark_restored()');
    const paused = await query(
      url,
      'select paused_at from workspace_media_settings order by workspace_id',
    );
    expect(paused.map((row) => row.paused_at)).toEqual([expect.any(Date), new Date(EARLIER), null]);
    expect((await rowOf(1))?.ended).toBeNull();
    expect((await rowOf(2))?.ended).toEqual(expect.any(Date));
    expect((await rowOf(3))?.ended).toEqual(new Date(EARLIER));
  });
});
