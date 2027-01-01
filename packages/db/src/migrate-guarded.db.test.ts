import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

const id = (n: number) => `01900000-0000-7000-8000-00000000000${n}`;
const WITH_STATE = id(1);
const WITHOUT = id(2);
const LONG_AGO = '2026-01-02T03:04:05.000Z';

let container: StartedPostgreSqlContainer;
let url: string;

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  url = await createDatabaseIn(container, 'guarded');
  await recordThrough(url, 100);
  const row = (key: string, state: string) =>
    `('${key}', '${id(9)}', '${id(8)}', '${id(7)}', '${key}', 'mastodon', 'post', 'auto', 'manual', 'Account',
      '${state}', '${LONG_AGO}')`;
  await query(
    url,
    `set session_replication_role = replica;
     insert into post_destinations (id, workspace_id, post_id, variant_id, social_account_id, provider, publish_type,
       delivery_mode, selection_source, account_label, provider_state, updated_at)
     values ${row(WITH_STATE, '{"uploadUrl":"https://upload.example.test/old"}')}, ${row(WITHOUT, '{}')}`,
  );
  await migrate({ connectionString: url });
}, 180_000);

afterAll(async () => {
  await container?.stop();
});

it('empties the working state of old sends, and leaves the time clean-ups count from', async () => {
  const rows = await query<{ updated_at: Date }>(
    url,
    'select id, provider_state, updated_at from post_destinations order by id',
  );
  expect(rows).toEqual(
    [WITH_STATE, WITHOUT].map((key) => ({
      id: key,
      provider_state: {},
      updated_at: new Date(LONG_AGO),
    })),
  );
});

it('switches the triggers of the table on again', async () => {
  const off = await query(
    url,
    `select tgname from pg_trigger
      where tgrelid = 'post_destinations'::regclass and not tgisinternal and tgenabled <> 'O'`,
  );
  expect(off).toEqual([]);
});
