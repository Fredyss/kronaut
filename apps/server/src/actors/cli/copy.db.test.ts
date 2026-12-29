import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestInstance,
  createTestUser,
  loginAs,
  type TestInstance,
} from '../../base/http/testing.ts';
import { fence } from '../../infrastructure/jobs/instance-fence.ts';
import { release, restoreComplete } from './instance.ts';
import { insertHook, insertKey, insertOpenLink } from './testing.ts';

const CLI = { kind: 'cli' } as const;
const logger = pino({ level: 'silent' });
const TRUSTED = { sessions: 1, links: 1, keys: 1, hooks: 1 };
const NONE = { sessions: 0, links: 0, keys: 0, hooks: 0 };

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
let instance: TestInstance;
let original: string;
let person: { readonly workspaceId: string; readonly userId: string };

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  instance = createTestInstance({ db });
  const userId = await createTestUser(db, 'copied');
  const workspaceId = await db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const { rows: made } = await sql<{ id: string }>`
      select workspace_id as id from provision_organization('Org', 'Copied', 'ws-copied', 'Europe/Bratislava')
    `.execute(trx);
    return made[0]?.id ?? '';
  });
  person = { userId, workspaceId };
});

afterAll(async () => {
  await Promise.all([db?.destroy(), owner?.destroy(), operator?.destroy()]);
  await test?.stop();
});

beforeEach(async () => {
  original = randomUUID();
  await rows(sql`delete from instance_state`);
  await start(original);
  await trust();
});

async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return await owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

function start(id: string): Promise<void> {
  return fence(db, id, logger);
}

function releaseAs(id: string): Promise<void> {
  return release({ db: operator, logger }, id);
}

// One of each thing a restore ends or pauses, as if people had signed in and confirmed.
async function trust(): Promise<void> {
  await rows(sql`delete from sessions`);
  await rows(sql`delete from webhook_endpoints`);
  await rows(sql`update access_grants set revoked_at = now() where revoked_at is null`);
  await rows(sql`update review_links set revoked_at = now() where revoked_at is null`);
  await loginAs(instance.app, 'copied');
  await owner.withTenant(person.workspaceId, { kind: 'user', id: person.userId }, async (trx) => {
    await insertKey(trx, person);
    await insertHook(trx, person);
    await insertOpenLink(trx, person);
  });
}

async function trusted(): Promise<unknown> {
  const [found] = await rows(sql`
    select (select count(*)::int from sessions) as sessions,
           (select count(*)::int from review_links where revoked_at is null) as links,
           (select count(*)::int from access_grants where revoked_at is null and paused_at is null) as keys,
           (select count(*)::int from webhook_endpoints where paused_at is null) as hooks`);
  return found;
}

async function waitForLock(): Promise<void> {
  await expect
    .poll(async () => {
      const [found] = await rows(
        sql<{ waiting: boolean }>`select exists (select 1 from pg_stat_activity
             where wait_event_type = 'Lock' and query like '%instance_release%') as waiting`,
      );
      return found?.waiting;
    })
    .toBe(true);
}

async function state(): Promise<unknown> {
  const [found] = await rows(
    sql`select instance_id, publishing_paused, paused_reason from instance_state`,
  );
  return found;
}

function heldFor(id: string) {
  return { instance_id: id, publishing_paused: true, paused_reason: 'instance_id_mismatch' };
}

function runningAs(id: string) {
  return { instance_id: id, publishing_paused: false, paused_reason: null };
}

describe('RES-05 a copy is a restore', () => {
  it('ends and pauses everything at the first start under a new id, and only then', async () => {
    const copy = randomUUID();
    await start(copy);
    expect(await trusted()).toEqual(NONE);
    expect(await state()).toEqual(heldFor(original));

    await trust();
    await start(copy);
    expect(await trusted()).toEqual(TRUSTED);

    await releaseAs(copy);
    expect(await state()).toEqual(runningAs(copy));
    await start(copy);
    expect(await trusted()).toEqual(TRUSTED);
  });

  it('changes nothing at a start under the same id', async () => {
    await start(original);
    expect(await trusted()).toEqual(TRUSTED);
    expect(await state()).toEqual(runningAs(original));
  });

  it('marks once when several processes start together', async () => {
    const copy = randomUUID();
    const epoch = () => rows(sql<{ e: number }>`select restore_epoch as e from instance_state`);
    const [before] = await epoch();
    await Promise.all([start(copy), start(copy), start(copy)]);
    expect(await epoch()).toEqual([{ e: (before?.e ?? 0) + 1 }]);
  });

  it('marks a copy at a release before its first start and releases nothing until the next', async () => {
    const copy = randomUUID();
    await expect(releaseAs(copy)).rejects.toThrow('kronaut release` again');
    expect(await trusted()).toEqual(NONE);
    expect(await state()).toEqual(heldFor(original));

    await trust();
    await start(copy);
    await releaseAs(copy);
    expect(await trusted()).toEqual(TRUSTED);
    expect(await state()).toEqual(runningAs(copy));
  });

  it.each(['start', 'release'])(
    'marks a copy held before the rule at its next %s',
    async (next) => {
      const copy = randomUUID();
      await rows(
        sql`update instance_state set publishing_paused = true, paused_reason = 'instance_id_mismatch'`,
      );
      if (next === 'start') await start(copy);
      else await expect(releaseAs(copy)).rejects.toThrow('kronaut release` again');
      expect(await trusted()).toEqual(NONE);
      expect(await state()).toEqual(heldFor(original));
    },
  );

  it('marks a copy of a database that is still held after a restore', async () => {
    await restoreComplete({ db: operator, logger });
    await trust();
    await start(randomUUID());
    expect(await trusted()).toEqual(NONE);
  });

  it('marks a copy of a copy, and the first copy again', async () => {
    const first = randomUUID();
    await start(first);
    await trust();
    await start(randomUUID());
    expect(await trusted()).toEqual(NONE);
    await trust();
    await start(first);
    expect(await trusted()).toEqual(NONE);
  });

  it('releases nothing when another id marks the database at the same moment', async () => {
    const [copy, other] = [randomUUID(), randomUUID()];
    await start(copy);
    let released: Promise<unknown> = Promise.resolve();
    await owner.withActor(CLI, async (trx) => {
      await sql`select instance_mark_copy(${other}::uuid)`.execute(trx);
      released = releaseAs(copy).then(
        () => 'released',
        () => 'refused',
      );
      await waitForLock();
    });
    expect(await released).toBe('refused');
    expect(await state()).toEqual(heldFor(original));
  });

  it.each(['start', 'release'])(
    'marks an id again after a %s put the old one back',
    async (back) => {
      const copy = randomUUID();
      await start(copy);
      if (back === 'start') await start(original);
      else await releaseAs(original);
      await trust();
      await start(copy);
      expect(await trusted()).toEqual(NONE);
      expect(await state()).toEqual(heldFor(original));
    },
  );
});
