import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Client } from 'pg';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

let container: StartedPostgreSqlContainer;

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
});

afterAll(async () => {
  await container.stop();
});

const W = '01900000-0000-7000-8000-000000000ab1';
const id = (n: number) => `01900000-0000-7000-8000-000000000${n}`;
const HASH = `decode(repeat('cd', 32), 'hex')`;

interface Seed {
  readonly n: number;
  readonly state: string;
  readonly authored: readonly boolean[];
  readonly dirty?: boolean;
  readonly content?: boolean;
}

function seeded({ n, state, authored, dirty = false, content = false }: Seed): string {
  const revisions = authored.map(
    (flag, index) => `insert into revision_destinations (workspace_id, post_id, post_version,
        social_account_id, publish_type, variant_id, content_hash, agent_authored)
      values ('${W}', '${id(n)}', ${index + 1}, '${id(900)}', 'post', '${id(901)}', ${HASH}, ${flag});`,
  );
  return `insert into posts (workspace_id, id, origin, agent_dirty)
      values ('${W}', '${id(n)}', 'ui', ${dirty});
    insert into post_destinations (workspace_id, id, post_id, social_account_id, provider, account_label, publish_type,
        selection_source, state, agent_content, approval_required)
      values ('${W}', '${id(n + 100)}', '${id(n)}', '${id(900)}', 'mastodon', 'X', 'post', 'manual', '${state}',
        ${content}, ${content});
    ${revisions.join('\n')}`;
}

it('marks posts by any mark of before and exempts only channels already on their way', async () => {
  const url = await createDatabaseIn(container, 'agent_mark');
  await recordThrough(url, 56);
  const seeds: readonly Seed[] = [
    { n: 101, state: 'draft', authored: [true] },
    { n: 102, state: 'draft', authored: [true, false] },
    { n: 103, state: 'draft', authored: [], dirty: true },
    { n: 104, state: 'failed', authored: [false], dirty: true },
    { n: 105, state: 'blocked', authored: [false], dirty: true },
    { n: 106, state: 'failed', authored: [true] },
    { n: 107, state: 'canceled', authored: [false], content: true },
    { n: 108, state: 'failed', authored: [false] },
  ];
  await query(
    url,
    `begin; set local session_replication_role = replica;
     do $$ declare c record; begin
       for c in select conname from pg_constraint
                 where conrelid = 'post_destinations'::regclass and contype = 'c' loop
         execute format('alter table post_destinations drop constraint %I', c.conname);
       end loop;
     end $$;
     insert into social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind,
         handle, display_name)
       values ('${W}', '${id(900)}', 'mastodon', '${id(902)}', 'a', 'user', 'x', 'X');
     ${seeds.map(seeded).join('\n')} commit;`,
  );
  await migrate({ connectionString: url });
  const rows = await query(
    url,
    `select right(p.id::text, 3)::int as n, p.agent_dirty as marked, d.agent_mark_exempt as exempt
       from posts p join post_destinations d on d.post_id = p.id order by p.id`,
  );
  expect(rows).toEqual([
    { n: 101, marked: true, exempt: false },
    { n: 102, marked: false, exempt: false },
    { n: 103, marked: true, exempt: false },
    { n: 104, marked: true, exempt: true },
    { n: 105, marked: true, exempt: true },
    { n: 106, marked: true, exempt: false },
    { n: 107, marked: true, exempt: false },
    { n: 108, marked: false, exempt: false },
  ]);
  await expect(
    query(
      url,
      `update post_destinations set agent_mark_exempt = true where post_id = '${id(108)}'`,
    ),
  ).rejects.toThrow(/only the migration exempts/);
  await expect(
    query(url, `update posts set agent_dirty = false where id = '${id(101)}'`),
  ).rejects.toThrow(/never cleared/);
});

it('waits for a publish claim that has read its channel but not locked its post', async () => {
  const url = await createDatabaseIn(container, 'agent_mark_claim');
  await recordThrough(url, 56);
  const claim = new Client({ connectionString: url });
  await claim.connect();
  await claim.query('begin');
  await claim.query('select post_id from post_destinations');
  const migrated = migrate({ connectionString: url });
  await vi.waitFor(async () => {
    const waiting = await query(
      url,
      `select 1 from pg_stat_activity
        where datname = current_database() and query like '%NOWAIT%' and pid <> pg_backend_pid()`,
    );
    expect(waiting).toHaveLength(1);
  });
  await claim.query('select id from posts for update');
  await claim.query('commit');
  await claim.end();
  await migrated;
});
