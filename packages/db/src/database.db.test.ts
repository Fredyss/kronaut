import { sql } from 'kysely';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from './actor.ts';
import {
  connectionWaitExpired,
  createDatabase,
  type Database,
  inTransaction,
  type TenantDb,
} from './database.ts';
import { startTestDatabase, type TestDatabase } from './testing.ts';

interface Tenant {
  userId: string;
  organizationId: string;
  workspaceId: string;
}

let test: TestDatabase;
let db: Database;
let broker: Database;
let single: Database;
let a: Tenant;
let b: Tenant;
let brandA: string;
let appId: string;

const SYSTEM: Actor = { kind: 'system' };

async function provision(label: string): Promise<Tenant> {
  const userId = await db.withActor(SYSTEM, async (trx) => {
    const result = await sql<{ id: string }>`
      select auth_create_user(${`${label}@example.test`}, ${`${label}@example.test`},
                              ${`User ${label}`}, 'hash', 'en') as id
    `.execute(trx);
    return result.rows[0]?.id ?? '';
  });
  return await db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const result = await sql<{ organization_id: string; workspace_id: string }>`
      select organization_id, workspace_id
        from provision_organization(${`Org ${label}`}, ${`Workspace ${label}`}, ${`ws-${label}`}, 'Europe/Bratislava')
    `.execute(trx);
    const row = result.rows[0];
    if (!row) throw new Error('provision_organization returned no row');
    return { userId, organizationId: row.organization_id, workspaceId: row.workspace_id };
  });
}

// provider_apps carries workspace_id for workspace apps but stays a global table (ADR-0067).
const TENANT_REFERENCES = `
  select c.conrelid::regclass || ' ' || c.conname as reference,
         exists (select 1 from unnest(c.conkey, c.confkey) k (source, target)
                   join pg_attribute s on s.attrelid = c.conrelid and s.attnum = k.source
                   join pg_attribute t on t.attrelid = c.confrelid and t.attnum = k.target
                  where s.attname = 'workspace_id' and t.attname = 'workspace_id') as scoped
    from pg_constraint c
   where c.contype = 'f' and c.connamespace = 'public'::regnamespace
     and c.conrelid <> 'provider_apps'::regclass and c.confrelid <> 'provider_apps'::regclass
     and (select count(*) from pg_attribute w
           where w.attrelid in (c.conrelid, c.confrelid) and w.attname = 'workspace_id')
         = case when c.conrelid = c.confrelid then 1 else 2 end`;

function asUser<T>(tenant: Tenant, run: (trx: TenantDb) => Promise<T>): Promise<T> {
  return db.withTenant(tenant.workspaceId, { kind: 'user', id: tenant.userId }, run);
}

async function insertAccount(tenant: Tenant): Promise<string> {
  const actor: Actor = { kind: 'user', id: tenant.userId };
  const { id } = await broker.withTenant(tenant.workspaceId, actor, (trx) =>
    trx
      .insertInto('social_accounts')
      .values({
        workspace_id: tenant.workspaceId,
        provider: 'mastodon',
        provider_app_id: appId,
        provider_account_id: `account-${tenant.workspaceId}`,
        account_kind: 'profile',
        display_name: 'Account',
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return id;
}

async function insertGroup(tenant: Tenant): Promise<string> {
  const { id } = await asUser(tenant, (trx) =>
    trx
      .insertInto('account_groups')
      .values({ workspace_id: tenant.workspaceId, name: 'Group' })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return id;
}

interface InsertedPost {
  readonly id: string;
  readonly variantId: string;
}

async function insertPost(tenant: Tenant): Promise<InsertedPost> {
  return await asUser(tenant, async (trx) => {
    const { id } = await trx
      .insertInto('posts')
      .values({
        workspace_id: tenant.workspaceId,
        origin: 'ui',
        created_by_user_id: tenant.userId,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const variant = await trx
      .insertInto('post_variants')
      .values({ workspace_id: tenant.workspaceId, post_id: id, is_default: true })
      .returning('id')
      .executeTakeFirstOrThrow();
    return { id, variantId: variant.id };
  });
}

async function insertProviderApp(): Promise<string> {
  const client = new pg.Client({ connectionString: test.ownerUrl });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>(
      "insert into provider_apps (provider, client_id) values ('mastodon', 'client') returning id",
    );
    return rows[0]?.id ?? '';
  } finally {
    await client.end();
  }
}

beforeAll(async () => {
  test = await startTestDatabase();
  broker = createDatabase({ connectionString: test.brokerUrl });
  db = createDatabase({ connectionString: test.appUrl, applicationName: 'kronaut-db-test' });
  single = createDatabase({ connectionString: test.appUrl, maxConnections: 1 });
  a = await provision('a');
  b = await provision('b');
  appId = await insertProviderApp();
  brandA = await db.withTenant(a.workspaceId, { kind: 'user', id: a.userId }, async (trx) => {
    const row = await trx
      .insertInto('brands')
      .values({ workspace_id: a.workspaceId, name: 'Brand A', slug: 'brand-a' })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row.id;
  });
});

afterAll(async () => {
  await db?.destroy();
  await broker?.destroy();
  await single?.destroy();
  await test?.stop();
});

describe('tenant scoping', () => {
  it('fails a tenant-table query made outside withTenant', async () => {
    const client = new pg.Client({ connectionString: test.appUrl });
    await client.connect();
    try {
      await expect(client.query('select * from brands')).rejects.toThrow();
    } finally {
      await client.end();
    }
    await expect(
      db.withActor(SYSTEM, (trx) => trx.selectFrom('brands').selectAll().execute()),
    ).rejects.toThrow();
  });

  it('sets app_workspace_id() and app_actor() for the transaction', async () => {
    const actor: Actor = { kind: 'user', id: a.userId };
    const row = await db.withTenant(a.workspaceId.toUpperCase(), actor, async (trx) => {
      const result = await sql<{ workspace: string; actor: string }>`
        select app_workspace_id() as workspace, app_actor() as actor
      `.execute(trx);
      return result.rows[0];
    });
    expect(row).toEqual({ workspace: a.workspaceId, actor: `user:${a.userId}` });
  });

  it('shows one moment and refuses writes in a snapshot', async () => {
    const actor: Actor = { kind: 'user', id: a.userId };
    const add = (slug: string) => (trx: TenantDb) =>
      trx.insertInto('brands').values({ workspace_id: a.workspaceId, name: slug, slug }).execute();
    const count = async (trx: TenantDb) =>
      (await trx.selectFrom('brands').select('id').execute()).length;
    const counts = await db.withTenant(
      a.workspaceId,
      actor,
      async (trx) => {
        const before = await count(trx);
        await db.withTenant(a.workspaceId, actor, add('added-meanwhile'));
        return [before, await count(trx)];
      },
      { snapshot: true },
    );
    expect(counts[1]).toBe(counts[0]);
    await expect(
      db.withTenant(a.workspaceId, actor, add('never'), { snapshot: true }),
    ).rejects.toThrow('read-only transaction');
  });

  it('withActor leaves the workspace unset', async () => {
    const row = await db.withActor({ kind: 'cli' }, async (trx) => {
      const result = await sql<{ actor: string; workspace: string | null }>`
        select app_actor() as actor, current_setting('app.workspace_id', true) as workspace
      `.execute(trx);
      return result.rows[0];
    });
    expect(row?.actor).toBe('cli');
    expect(row?.workspace ?? '').toBe('');
  });

  it('does not leak settings to the next transaction on the same connection', async () => {
    await single.withTenant(a.workspaceId, SYSTEM, async () => {});
    await expect(
      single.withActor(SYSTEM, (trx) => trx.selectFrom('brands').selectAll().execute()),
    ).rejects.toThrow();
    const actor = await single.withActor(SYSTEM, async (trx) => {
      const result = await sql<{ actor: string }>`select app_actor() as actor`.execute(trx);
      return result.rows[0]?.actor;
    });
    expect(actor).toBe('system');
  });

  it('rolls back when the callback throws', async () => {
    const actor: Actor = { kind: 'user', id: a.userId };
    await expect(
      db.withTenant(a.workspaceId, actor, async (trx) => {
        await trx
          .insertInto('brands')
          .values({ workspace_id: a.workspaceId, name: 'Doomed', slug: 'doomed' })
          .execute();
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    const rows = await db.withTenant(a.workspaceId, actor, (trx) =>
      trx.selectFrom('brands').select('slug').where('slug', '=', 'doomed').execute(),
    );
    expect(rows).toEqual([]);
  });

  it('hides a brand from another workspace', async () => {
    const seenByA = await db.withTenant(a.workspaceId, { kind: 'user', id: a.userId }, (trx) =>
      trx.selectFrom('brands').select('id').execute(),
    );
    expect(seenByA.map((row) => row.id)).toContain(brandA);

    const seenByB = await db.withTenant(b.workspaceId, { kind: 'user', id: b.userId }, (trx) =>
      trx.selectFrom('brands').select('id').where('id', '=', brandA).execute(),
    );
    expect(seenByB).toEqual([]);
  });

  it('rejects a cross-tenant reference with a foreign key violation (TEN-02)', async () => {
    await expect(
      db.withTenant(b.workspaceId, { kind: 'user', id: b.userId }, (trx) =>
        trx
          .insertInto('locations')
          .values({ workspace_id: b.workspaceId, brand_id: brandA, name: 'Stolen' })
          .execute(),
      ),
    ).rejects.toMatchObject({ code: '23503' });
  });

  it('rejects a group member, post or destination that points into another workspace (TEN-02)', async () => {
    const [accountA, accountB] = [await insertAccount(a), await insertAccount(b)];
    const [groupB, postA, postB] = [await insertGroup(b), await insertPost(a), await insertPost(b)];
    const member = (accountId: string) =>
      asUser(b, (trx) =>
        trx
          .insertInto('account_group_members')
          .values({ workspace_id: b.workspaceId, group_id: groupB, social_account_id: accountId })
          .execute(),
      );
    const destination = (post: InsertedPost, accountId: string) =>
      asUser(b, (trx) =>
        trx
          .insertInto('post_destinations')
          .values({
            workspace_id: b.workspaceId,
            post_id: post.id,
            variant_id: post.variantId,
            social_account_id: accountId,
            provider: 'mastodon',
            publish_type: 'post',
            selection_source: 'manual',
            account_label: 'Label',
          })
          .execute(),
      );

    await expect(member(accountA)).rejects.toMatchObject({ code: '23503' });
    await expect(destination(postB, accountA)).rejects.toMatchObject({
      constraint: 'post_destinations_workspace_id_social_account_id_fkey',
    });
    await expect(destination(postA, accountB)).rejects.toMatchObject({ code: '23503' });
    await member(accountB);
    await destination(postB, accountB);
  });

  it('keys every reference between tenant tables by workspace (TEN-02)', async () => {
    const client = new pg.Client({ connectionString: test.ownerUrl });
    await client.connect();
    try {
      const { rows } = await client.query<{ reference: string; scoped: boolean }>(
        TENANT_REFERENCES,
      );
      expect(rows.length).toBeGreaterThan(50);
      expect(rows.filter((row) => !row.scoped).map((row) => row.reference)).toEqual([]);
    } finally {
      await client.end();
    }
  });

  it('rejects writing a row into another workspace', async () => {
    await expect(
      db.withTenant(b.workspaceId, { kind: 'user', id: b.userId }, (trx) =>
        trx
          .insertInto('brands')
          .values({ workspace_id: a.workspaceId, name: 'Injected', slug: 'injected' })
          .execute(),
      ),
    ).rejects.toMatchObject({ code: '42501' });
  });

  it('rejects a non-uuid workspace id', async () => {
    await expect(db.withTenant('nope', SYSTEM, async () => {})).rejects.toThrow(TypeError);
  });
});

describe('type parsing', () => {
  it('returns timestamp and date as raw strings and timestamptz as Date', async () => {
    const actor: Actor = { kind: 'user', id: a.userId };
    const previousTz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const { post, campaign } = await db.withTenant(a.workspaceId, actor, async (trx) => {
        const post = await trx
          .insertInto('posts')
          .values({
            workspace_id: a.workspaceId,
            origin: 'ui',
            schedule_mode: 'local_per_destination',
            schedule_local: '2026-03-29 02:30:00',
            schedule_tz: 'Europe/Bratislava',
          })
          .returning(['schedule_local', 'created_at'])
          .executeTakeFirstOrThrow();
        const campaign = await trx
          .insertInto('campaigns')
          .values({ workspace_id: a.workspaceId, name: 'Spring', starts_on: '2026-03-29' })
          .returning(['starts_on', 'created_at'])
          .executeTakeFirstOrThrow();
        return { post, campaign };
      });
      expect(post.schedule_local).toBe('2026-03-29 02:30:00');
      expect(campaign.starts_on).toBe('2026-03-29');
      expect(post.created_at).toBeInstanceOf(Date);
      expect(campaign.created_at).toBeInstanceOf(Date);
    } finally {
      if (previousTz === undefined) delete process.env.TZ;
      else process.env.TZ = previousTz;
    }
  });

  it('returns bigint columns as strings', async () => {
    const actor: Actor = { kind: 'user', id: a.userId };
    const row = await db.withTenant(a.workspaceId, actor, async (trx) =>
      trx
        .insertInto('usage_counters')
        .values({
          organization_id: a.organizationId,
          metric: 'posts.published',
          period_start: '2026-03-01',
          count: '9007199254740993',
        })
        .returning(['count', 'period_start'])
        .executeTakeFirstOrThrow(),
    );
    expect(row.count).toBe('9007199254740993');
    expect(row.period_start).toBe('2026-03-01');
  });
});

describe('sweeps', () => {
  const calls = [
    ['dueDestinations', (limit?: number) => db.sweeps.dueDestinations(limit)],
    ['expiredLeases', (limit?: number) => db.sweeps.expiredLeases(limit)],
    ['verifyingDestinations', (limit?: number) => db.sweeps.verifyingDestinations(limit)],
    ['quarantineDestinations', (limit?: number) => db.sweeps.quarantineDestinations(limit)],
    ['expiringCredentials', (limit?: number) => db.sweeps.expiringCredentials(3600, limit)],
  ] as const;

  for (const [name, call] of calls) {
    it(`${name} returns an array and enforces the limit range`, async () => {
      const rows = await call();
      expect(Array.isArray(rows)).toBe(true);
      expect(await call(1)).toEqual(expect.any(Array));
      expect(await call(1000)).toEqual(expect.any(Array));
      await expect(call(0)).rejects.toThrow(RangeError);
      await expect(call(1001)).rejects.toThrow(RangeError);
    });
  }

  it('maps definer function rows to workspaceId and id', async () => {
    const due = '00000000-0000-7000-8000-000000000211';
    const leased = '00000000-0000-7000-8000-000000000221';
    const owner = new pg.Client({ connectionString: test.ownerUrl });
    await owner.connect();
    try {
      await owner.query('set session_replication_role = replica');
      const insert = `
        insert into post_destinations (workspace_id, id, post_id, social_account_id, provider, publish_type,
          selection_source, account_label, state, version, frozen_at, frozen_post_version, content_hash,
          content_hash_v, scheduled_local, scheduled_tz, scheduled_at, deadline_at, run_at, lease_until,
          claimed_attempt_id, scheduled_by_user_id)
        values ($1, $2, gen_random_uuid(), gen_random_uuid(), 'bluesky', 'post', 'manual', 'A', $3, 2, now(), 1,
          decode(repeat('aa', 32), 'hex'), 1, '2026-11-02 09:00', 'Europe/Bratislava', now() - interval '3 hours',
          now() + interval '3 hours', $4, $5, $6, gen_random_uuid())`;
      await owner.query(insert, [
        a.workspaceId,
        due,
        'scheduled',
        new Date(Date.now() - 3 * 3_600_000),
        null,
        null,
      ]);
      await owner.query(insert, [
        a.workspaceId,
        leased,
        'publishing',
        null,
        new Date(Date.now() - 600_000),
        '00000000-0000-7000-8000-0000000000f1',
      ]);
    } finally {
      await owner.end();
    }

    expect(await db.sweeps.dueDestinations()).toEqual([{ workspaceId: a.workspaceId, id: due }]);
    expect(await db.sweeps.expiredLeases(10)).toEqual([{ workspaceId: a.workspaceId, id: leased }]);
    expect(await db.sweeps.verifyingDestinations()).toEqual([]);
    expect(await db.sweeps.quarantineDestinations()).toEqual([]);
    expect(await db.sweeps.expiringCredentials(86_400)).toEqual([]);
  });
});

describe('inTransaction', () => {
  it('is true inside withActor and withTenant, also after an await, and false outside', async () => {
    const seen = async (): Promise<boolean> => {
      await Promise.resolve();
      return inTransaction();
    };
    expect(await seen()).toBe(false);
    expect(await db.withActor(SYSTEM, seen)).toBe(true);
    expect(await asUser(a, seen)).toBe(true);
    expect(await seen()).toBe(false);
  });
});

describe('waiting for a connection', () => {
  it('ends with an error that names the wait, and the next request works', async () => {
    const small = createDatabase({
      connectionString: test.appUrl,
      maxConnections: 1,
      connectionWaitMs: 200,
    });
    try {
      const error = await small.withActor(SYSTEM, () =>
        small.withActor(SYSTEM, async () => null).catch((caught: unknown) => caught),
      );
      expect(connectionWaitExpired(error)).toBe(true);
      expect(await small.withActor(SYSTEM, async () => 1)).toBe(1);
    } finally {
      await small.destroy();
    }
  });
});

describe('a connection lost inside a transaction', () => {
  it('fails the next query instead of ending the process', async () => {
    const reasons: string[] = [];
    const short = createDatabase({
      connectionString: test.appUrl,
      applicationName: 'cut-me',
      onPoolError: (error) => reasons.push(error.message),
    });
    const owner = createDatabase({ connectionString: test.ownerUrl });
    const cut = async () => {
      await owner.withActor(SYSTEM, (other) =>
        sql`select pg_terminate_backend(pid) from pg_stat_activity
             where application_name = 'cut-me'`.execute(other),
      );
      await new Promise((resolve) => setTimeout(resolve, 200));
    };
    const reason = 'terminating connection due to administrator command';
    try {
      const lost = short.withActor(SYSTEM, async (trx) => {
        await cut();
        await sql`select 1`.execute(trx);
      });
      await expect(lost).rejects.toThrow('not queryable');
      expect(reasons).toEqual([reason]);
      expect(await short.withActor(SYSTEM, async () => 1)).toBe(1);
      await cut();
      expect(reasons).toEqual([reason, reason]);
    } finally {
      await short.destroy();
      await owner.destroy();
    }
  });
});

describe('time limits', () => {
  it('gives up on a held lock and on a slow statement, and the next request works', async () => {
    const limited = createDatabase({
      connectionString: test.appUrl,
      lockTimeoutMs: 100,
      statementTimeoutMs: 1_000,
    });
    const lock = sql`select pg_advisory_xact_lock(4711)`;
    const ask = (statement = lock) => limited.withActor(SYSTEM, (trx) => statement.execute(trx));
    try {
      await db.withActor(SYSTEM, async (trx) => {
        await lock.execute(trx);
        await expect(ask()).rejects.toMatchObject({ code: '55P03' });
      });
      await expect(ask(sql`select pg_sleep(5)`)).rejects.toMatchObject({ code: '57014' });
      await ask();
    } finally {
      await limited.destroy();
    }
  });
});
