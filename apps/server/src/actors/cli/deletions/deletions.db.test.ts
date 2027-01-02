import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFile, mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DeletionKind } from '../../../infrastructure/deletion-log/lines.ts';
import { type DeletionLog, deletionLogIn } from '../../../infrastructure/deletion-log/log.ts';
import { readLog } from '../../../infrastructure/deletion-log/read.ts';
import { registerDeletionLog } from '../../../infrastructure/deletion-log/register.ts';
import { type ExportsDb, startExports, type Tenant } from '../../workspace-export/testing/setup.ts';

const CLI_PATH = join(import.meta.dirname, '..', '..', '..', 'cli.ts');
const LOG_IS_NEW = 'does not go back to the first deletion';

let test: TestDatabase;
let exports: ExportsDb;
let tenant: Tenant;
let data: string;
let log: DeletionLog;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
  await exports.query(sql`insert into instance_state (instance_id) values (${randomUUID()})`);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
});

beforeEach(async () => {
  tenant = await exports.tenant(`cli-${++count}`);
  data = await mkdtemp(join(tmpdir(), 'kronaut-cli-'));
  log = deletionLogIn(data, pino({ level: 'silent' }));
  await exports.query(sql`update instance_state set deletion_log_id = null`);
  await registerDeletionLog(exports.db, log, pino({ level: 'silent' }));
  return () => rm(data, { recursive: true, force: true });
});

function kronaut(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const env = {
    PATH: process.env.PATH ?? '',
    LANG: 'C',
    TZ: 'UTC',
    KRONAUT_DATA_DIR: data,
    KRONAUT_DATABASE_URL: test.appUrl,
    KRONAUT_OPERATOR_DATABASE_URL: test.operatorUrl,
  };
  return new Promise((resolve) => {
    execFile(process.execPath, [CLI_PATH, ...args], { env }, (error, out, err) => {
      const code = error === null ? 0 : typeof error.code === 'number' ? error.code : -1;
      resolve({ code, out, err });
    });
  });
}

async function isClosed(): Promise<boolean> {
  const [row] = await exports.query(sql<{ closed: boolean }>`
    select deletion_requested_at is not null as closed from workspaces
     where id = ${tenant.workspaceId}`);
  return row?.closed === true;
}

function noted(kind: DeletionKind, workspaceId = tenant.workspaceId): Promise<void> {
  return log.logged((record) => record({ kind, workspaceId }));
}

async function unconfirmed(kind: DeletionKind): Promise<void> {
  const lost = Object.assign(new Error('gone'), { code: '08006' });
  const action = async (record: Parameters<Parameters<DeletionLog['logged']>[0]>[0]) => {
    await record({ kind, workspaceId: tenant.workspaceId });
    throw lost;
  };
  await expect(log.logged(action)).rejects.toThrow('gone');
}

describe('kronaut workspace', () => {
  it('says what it would do, and does it with --yes', async () => {
    const id = tenant.workspaceId;
    const plan = await kronaut('workspace', 'delete', id);
    expect(plan).toMatchObject({ code: 0, err: '' });
    expect(plan.out).toContain(`"${tenant.label}" (${id})`);
    expect(await isClosed()).toBe(false);

    const done = await kronaut('workspace', 'delete', encodePublicId('workspace', id), '--yes');
    expect(done).toMatchObject({ code: 0, err: '' });
    expect(done.out).toContain(`kronaut workspace undo-deletion ${id} --yes`);
    expect(await isClosed()).toBe(true);

    expect((await kronaut('workspace', 'undo-deletion', id)).out).toContain('Add --yes');
    expect(await isClosed()).toBe(true);
    const undone = await kronaut('workspace', 'undo-deletion', id, '--yes');
    expect(undone.out).toContain('is open again. Canceled posts: 0');
    expect(await isClosed()).toBe(false);
    expect((await readLog([log.path])).entries).toHaveLength(2);
  });

  it('names what is in the way', async () => {
    const id = tenant.workspaceId;
    const answers = await Promise.all([
      kronaut('workspace', 'delete', randomUUID(), '--yes'),
      kronaut('workspace', 'undo-deletion', id, '--yes'),
      kronaut('workspace', 'delete', 'my workspace'),
    ]);
    expect(answers.map(({ code }) => code)).toEqual([1, 1, 2]);
    expect(answers[0]?.err).toBe('no open workspace has this id\n');
    expect(answers[1]?.err).toBe('no closed workspace has this id\n');
    expect(answers[2]?.err).toContain('start with ws_');
    await exports.request(tenant);
    const waiting = await kronaut('workspace', 'delete', id, '--yes');
    expect(waiting).toMatchObject({ code: 1 });
    expect(waiting.err).toContain('is still being made');
    expect((await readLog([log.path])).entries).toEqual([]);
  });
});

describe('kronaut deletions list', () => {
  it('shows nothing to do on an intact server', async () => {
    await kronaut('workspace', 'delete', tenant.workspaceId, '--yes');
    const { out, code } = await kronaut('deletions', 'list');
    expect(code).toBe(0);
    expect(out).toContain(`${tenant.workspaceId}, deleted after`);
    expect(out).not.toContain('kronaut workspace');
    expect(out).not.toContain(LOG_IS_NEW);
  });

  it('names an erased reviewer who is back, by the address that came back', async () => {
    const add = async (address: string, token = address) => {
      const [row] = await exports.db.withTenant(
        tenant.workspaceId,
        { kind: 'user', id: tenant.userId },
        async (trx) =>
          (
            await sql<{ id: string }>`
            insert into review_links (workspace_id, token_hash, invitee_email, invitee_email_normalized, expires_at, created_by)
            values (${tenant.workspaceId}, sha256(${token + count}::bytea), ${address}, ${address},
                    now() + interval '1 day', ${tenant.userId}) returning id`.execute(trx)
          ).rows,
      );
      return row?.id ?? '';
    };
    const back = await add('back@outside.test');
    await add('never-erased@outside.test');
    const erased = await add('gone@outside.test');
    await exports.db.withTenant(
      tenant.workspaceId,
      { kind: 'user', id: tenant.userId },
      async (trx) => {
        await sql`update review_links set revoked_at = now(), revoked_by = ${tenant.userId} where id = ${erased}`.execute(
          trx,
        );
        await sql`select erase_reviewer('gone@outside.test')`.execute(trx);
      },
    );
    const again = await add('back@outside.test', 'again');
    for (const reviewLinkIds of [[back, erased, randomUUID()], [again]]) {
      await log.logged((record) =>
        record({ kind: 'reviewer.erased', workspaceId: tenant.workspaceId, reviewLinkIds }),
      );
    }
    const { out } = await kronaut('deletions', 'list');
    expect(out.split('back@outside.test')).toHaveLength(2);
    expect(out).toContain(`back@outside.test in ${tenant.workspaceId}, erased on`);
    expect(out).not.toContain('never-erased');
    expect(out).not.toContain('erased.invalid');
    expect(out).not.toContain('kronaut workspace delete');
    expect(out).not.toContain('opened again');
    await exports.query(sql`
      update workspaces set deletion_requested_at = now() where id = ${tenant.workspaceId}`);
    const closed = await kronaut('deletions', 'list');
    expect(closed.out).toMatch(/back@outside\.test in .*only if it is opened again/);
  });

  it('names what a restore brought back, reopening first', async () => {
    const undone = await exports.tenant(`${tenant.label}-undone`);
    await noted('workspace.deletion_requested');
    await noted('workspace.deleted');
    await noted('workspace.deletion_requested', undone.workspaceId);
    await noted('workspace.deletion_undone', undone.workspaceId);
    await exports.query(sql`
      update workspaces set deletion_requested_at = now() where id = ${undone.workspaceId}`);
    const { out } = await kronaut('deletions', 'list');
    expect(out).toContain(`${tenant.workspaceId}, deleted on`);
    expect(out).toMatch(new RegExp(`${undone.workspaceId}, deleted after .*undone in the log`));
    const reopen = out.indexOf(`kronaut workspace undo-deletion ${undone.workspaceId}\n`);
    const repeat = out.indexOf(`kronaut workspace delete ${tenant.workspaceId}\n`);
    expect(reopen).toBeGreaterThan(-1);
    expect(repeat).toBeGreaterThan(reopen);
  });

  it('asks to check what is unconfirmed, and never hides a request behind it', async () => {
    await noted('workspace.deletion_requested');
    await unconfirmed('workspace.deletion_undone');
    const { out } = await kronaut('deletions', 'list');
    expect(out).toMatch(
      new RegExp(`${tenant.workspaceId}, deletion requested on .*unconfirmed, check first`),
    );
    expect(out).toContain(`delete ${tenant.workspaceId}  # unconfirmed, check first`);
  });

  it('leaves out what was undone, and what is gone', async () => {
    await noted('workspace.deletion_requested');
    await noted('workspace.deletion_undone');
    await noted('workspace.deleted', randomUUID());
    expect((await kronaut('deletions', 'list')).out).not.toContain('kronaut workspace');
  });

  it('points to the copy when the log is missing or new, and reads both', async () => {
    await noted('workspace.deleted');
    const copy = join(data, 'copy.jsonl');
    await rename(log.path, copy);
    expect((await kronaut('deletions', 'list')).out).toContain(LOG_IS_NEW);
    await noted('workspace.deletion_requested', randomUUID());
    const alone = await kronaut('deletions', 'list');
    expect(alone.out).toContain(LOG_IS_NEW);
    expect(alone.out).not.toContain(tenant.workspaceId);
    const both = await kronaut('deletions', 'list', '--file', copy);
    expect(both.out).not.toContain(LOG_IS_NEW);
    expect(both.out).toContain(`kronaut workspace delete ${tenant.workspaceId}`);
  });

  it('does not store the id of a log that an import made', async () => {
    await rm(log.path);
    await exports.query(sql`update instance_state set deletion_log_id = null`);
    await log.ensure({ afterImport: true });
    await registerDeletionLog(exports.db, log, pino({ level: 'silent' }));
    expect((await kronaut('deletions', 'list')).out).toContain(LOG_IS_NEW);
  });

  it('reports a line it cannot read, and a file it cannot open', async () => {
    await appendFile(log.path, '{"entry":"0199\n');
    expect((await kronaut('deletions', 'list')).out).toContain(`${log.path}: line 2 cannot`);
    const missing = join(data, 'nowhere.jsonl');
    expect(await kronaut('deletions', 'list', '--file', missing)).toEqual({
      code: 1,
      out: '',
      err: `cannot read ${missing}\n`,
    });
  });

  it('lists receipts from a date on', async () => {
    const [old, recent] = [randomUUID(), randomUUID()];
    await exports.query(sql`
      insert into deletion_receipts (subject_kind, subject_id, requested_at, completed_at, counts)
      values ('workspace', ${old}, '2026-01-01', '2026-01-08', '{}'),
             ('workspace', ${recent}, '2026-02-01', '2026-02-08', '{}')`);
    const all = await kronaut('deletions', 'list');
    expect(all.out).toContain(`workspace ${old}, January 8, 2026`);
    const { out } = await kronaut('deletions', 'list', '--since', '2026-02-08');
    expect(out).toContain(recent);
    expect(out).not.toContain(old);
    expect((await kronaut('deletions', 'list', '--since', 'soon')).code).toBe(2);
  });
});
