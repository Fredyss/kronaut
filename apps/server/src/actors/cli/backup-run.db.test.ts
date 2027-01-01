import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { POSTGRES_IMAGE, startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OPERATOR_SOURCE } from '../../access/audit/write.ts';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { close, undo } from '../../flow/workspace-deletion/deletion.ts';
import { DELETIONS_FILE } from '../../infrastructure/deletion-log/lines.ts';
import { deletionLogIn, type LogHead } from '../../infrastructure/deletion-log/log.ts';
import { readLog } from '../../infrastructure/deletion-log/read.ts';
import { registerDeletionLog } from '../../infrastructure/deletion-log/register.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { importArchive } from './backup/import.ts';
import { spawnPgTools } from './backup/pg-tools.ts';
import { runBackup } from './backup/run.ts';
import { reviewDeletions } from './deletions.ts';
import { CommandError } from './errors.ts';
import { release, restoreComplete } from './instance.ts';
import { dockerLauncher, psql } from './testing.ts';

const SYSTEM: Actor = { kind: 'system' };
const NOW = Temporal.Instant.from('2026-10-23T09:30:00Z');

function withDb(url: string, dbname: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${dbname}`;
  return parsed.toString();
}

let test: TestDatabase;
let work: string;
const logger = pino({ level: 'silent' });
const pg = spawnPgTools(dockerLauncher(POSTGRES_IMAGE));

beforeAll(async () => {
  test = await startTestDatabase();
  work = await mkdtemp(join(tmpdir(), 'kronaut-backup-run-'));
  const owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
  await owner.destroy();
  await psql(POSTGRES_IMAGE, test.ownerUrl, 'create database restored');
});

afterAll(async () => {
  await test?.stop();
  if (work !== undefined) await rm(work, { recursive: true, force: true });
});

async function instanceState(db: Database) {
  return await db.withActor(SYSTEM, async (trx) => {
    const result = await sql<{
      restore_epoch: number;
      publishing_paused: boolean;
      paused_reason: string | null;
      instance_id: string;
    }>`select restore_epoch, publishing_paused, paused_reason, instance_id from instance_state`.execute(
      trx,
    );
    return result.rows;
  });
}

describe('kronaut backup run', () => {
  it('clears leftovers before it copies the deletion log, which a full disk refuses', async () => {
    const dir = await mkdtemp(join(work, 'full-'));
    const unfinished = join(dir, 'media-copies', '.new-a');
    await mkdir(unfinished, { recursive: true });
    await mkdir(join(dir, DELETIONS_FILE));
    const deletionLog = join(dir, 'live.jsonl');
    await writeFile(deletionLog, '{"a":1}\n');
    const recipient = await identityToRecipient(await generateIdentity());
    const deps = { migrationUrl: test.ownerUrl, recipient, mediaDir: join(dir, 'none'), pg };
    await expect(runBackup({ ...deps, deletionLog, now: NOW, logger }, dir)).rejects.toThrow(
      'EISDIR',
    );
    expect(await readdir(join(dir, 'media-copies'))).toEqual([]);
  });

  it('writes a rotated archive that restores through quarantine to release', async () => {
    const sourceId = randomUUID();
    const app = createDatabase({ connectionString: test.appUrl });
    const live = deletionLogIn(join(work, 'data'), logger);
    const copy = join(work, 'backups', DELETIONS_FILE);
    const deletions = { db: app, log: live };
    let closed: string;
    try {
      await app.withActor(SYSTEM, (trx) =>
        sql`select instance_fence(${sourceId}::uuid)`.execute(trx),
      );
      await app.withActor(SYSTEM, (trx) =>
        sql`select auth_create_user('run@example.test', 'run@example.test', 'Run', 'hash', 'en')`.execute(
          trx,
        ),
      );
      const userId = await createTestUser(app, 'closing');
      closed = await provisionTestWorkspace(app, userId, 'closing');
      await registerDeletionLog(app, live, logger);
      await close(deletions, { workspaceId: closed, name: null }, OPERATOR_SOURCE);
    } catch (err) {
      await app.destroy();
      throw err;
    }

    const dir = join(work, 'backups');
    await mkdir(dir);
    const existing = [
      'kronaut-20260601T033000Z.age',
      ...Array.from({ length: 7 }, (_, i) => `kronaut-202610${16 + i}T033000Z.age`),
      'notes.txt',
    ];
    for (const name of existing) await writeFile(join(dir, name), '');
    const identity = await generateIdentity();
    const path = await runBackup(
      {
        migrationUrl: test.ownerUrl,
        recipient: await identityToRecipient(identity),
        mediaDir: join(work, 'no-media'),
        deletionLog: live.path,
        pg,
        now: NOW,
        logger,
      },
      dir,
    );
    expect(path).toBe(join(dir, 'kronaut-20261023T093000Z.age'));
    expect((await readdir(dir)).sort()).toEqual(
      [
        'kronaut-20260601T033000Z.age',
        ...Array.from({ length: 6 }, (_, i) => `kronaut-202610${17 + i}T033000Z.age`),
        'kronaut-20261023T093000Z.age',
        'kronaut-20261023T093000Z.media',
        'media-copies',
        'notes.txt',
        DELETIONS_FILE,
      ].sort(),
    );
    expect((await readLog([copy])).entries).toMatchObject([
      { kind: 'workspace.deletion_requested', workspaceId: closed, confirmed: true },
    ]);
    await undo(deletions, closed, OPERATOR_SOURCE);
    await app.destroy();
    const beforeImport = Date.now();
    const fresh = deletionLogIn(join(work, 'new-data'), logger);

    const identityFile = join(work, 'identity.txt');
    await writeFile(identityFile, `${identity}\n`, { mode: 0o600 });
    const { epoch } = await importArchive(
      {
        migrationUrl: withDb(test.ownerUrl, 'restored'),
        mediaDir: join(work, 'restored-media'),
        ...{ mediaKeysDir: join(work, 'no-keys'), lostMediaKeys: [] },
        keyring: createKeyring(new Map([[1, randomBytes(32)]])),
        pg,
        logger,
        deletionLog: fresh,
      },
      path,
      identityFile,
    );

    const operator = createDatabase({ connectionString: withDb(test.operatorUrl, 'restored') });
    const owner = createDatabase({ connectionString: withDb(test.ownerUrl, 'restored') });
    try {
      expect(await instanceState(owner)).toEqual([
        {
          restore_epoch: epoch,
          publishing_paused: true,
          paused_reason: 'restore_quarantine',
          instance_id: sourceId,
        },
      ]);
      const users = await owner.withActor(
        SYSTEM,
        async (trx) => (await sql<{ email: string }>`select email from users`.execute(trx)).rows,
      );
      expect(users.map(({ email }) => email).sort()).toEqual([
        'closing@example.test',
        'run@example.test',
      ]);

      const review = async (paths: readonly string[], head: LogHead | null) =>
        await reviewDeletions(
          { operator, app: owner },
          { ...(await readLog(paths)), live: head },
          null,
        );
      const marked = await fresh.ensure();
      expect(marked).toMatchObject({ afterImport: true });
      const alone = await review([fresh.path], marked);
      expect(alone).toMatchObject({ logIncomplete: true, closed: [{ id: closed, undo: null }] });
      expect(alone.closed[0]?.deleteAfter.epochMilliseconds).toBeGreaterThanOrEqual(
        beforeImport - 1000 + 7 * 24 * 60 * 60 * 1000,
      );
      const withOldLog = await review([live.path, fresh.path], marked);
      expect(withOldLog).toMatchObject({
        logIncomplete: false,
        closed: [{ id: closed, undo: 'undone' }],
        back: [],
      });

      expect(await restoreComplete({ db: operator, logger })).toBe(epoch + 1);
      expect(await instanceState(owner)).toMatchObject([
        { publishing_paused: true, paused_reason: 'restore_quarantine' },
      ]);
      const releasedId = randomUUID();
      await expect(release({ db: operator, logger }, releasedId)).rejects.toThrow(CommandError);
      await release({ db: operator, logger }, releasedId);
      expect(await instanceState(owner)).toEqual([
        {
          restore_epoch: epoch + 2,
          publishing_paused: false,
          paused_reason: null,
          instance_id: releasedId,
        },
      ]);
    } finally {
      await operator.destroy();
      await owner.destroy();
    }
  });
});
