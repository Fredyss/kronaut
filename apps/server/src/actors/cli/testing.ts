import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { PgLauncher } from './backup/pg-tools.ts';

const DB = join(import.meta.dirname, '../../../../../packages/db');
const BASELINE = join(DB, 'schema/v1.sql');
const MIGRATIONS = join(DB, 'migrations');
const MARK_RESTORED = /CREATE FUNCTION instance_mark_restored\(\)[\s\S]*?END \$\$;/;

const execFileAsync = promisify(execFile);

function dockerHost(dbname: string): string {
  const url = new URL(dbname);
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    url.hostname = 'host.docker.internal';
  }
  return url.toString();
}

export const dockerArgs = ['run', '--rm', '-i', '--add-host=host.docker.internal:host-gateway'];

export function dockerLauncher(image: string): PgLauncher {
  return (tool, args, dbname) => [
    'docker',
    [
      ...dockerArgs,
      '-e',
      'PGPASSWORD',
      image,
      tool,
      ...args,
      ...(dbname === undefined ? [] : ['--dbname', dockerHost(dbname)]),
    ],
  ];
}

export async function psql(image: string, url: string, command: string): Promise<void> {
  const target = new URL(url);
  const password = decodeURIComponent(target.password);
  target.password = '';
  const args = ['psql', dockerHost(target.toString()), '-c', command];
  await execFileAsync('docker', [...dockerArgs, '-e', 'PGPASSWORD', image, ...args], {
    env: { ...process.env, PGPASSWORD: password },
  });
}

export async function olderMarkRestored(): Promise<string> {
  const found = MARK_RESTORED.exec(await readFile(BASELINE, 'utf8'));
  if (found === null) throw new Error('v1.sql has no instance_mark_restored');
  return found[0].replace('CREATE FUNCTION ', 'CREATE OR REPLACE FUNCTION public.');
}

export async function migrationSql(name: string): Promise<string> {
  const file = (await readdir(MIGRATIONS)).find((entry) => entry.endsWith(`_${name}.sql`));
  if (file === undefined) throw new Error(`no migration is called ${name}`);
  return await readFile(join(MIGRATIONS, file), 'utf8');
}

export interface RowOwner {
  readonly workspaceId: string;
  readonly userId: string;
}

async function insertOpenLink(trx: TenantDb, { workspaceId, userId }: RowOwner): Promise<void> {
  await trx
    .insertInto('review_links')
    .values({
      workspace_id: workspaceId,
      token_hash: randomBytes(32),
      invitee_email: 'client@outside.test',
      invitee_email_normalized: 'client@outside.test',
      expires_at: sql<Date>`now() + interval '7 days'`,
      created_by: userId,
    })
    .execute();
}

export async function insertOptIn(trx: TenantDb, { workspaceId, userId }: RowOwner): Promise<void> {
  await trx
    .insertInto('assistant_settings')
    .values({
      workspace_id: workspaceId,
      company: 'anthropic',
      data_version: 1,
      enabled_by_user_id: userId,
      enabled_at: sql<Date>`now()`,
    })
    .execute();
}

export async function insertSession(trx: TenantDb, userId: string): Promise<void> {
  await sql`
    insert into sessions (token_hash, user_id, expires_at, idle_expires_at, reauthenticated_at)
    values (${randomBytes(32)}, ${userId}, now() + interval '1 day', now() + interval '1 day', now())
  `.execute(trx);
}

export async function insertAccess(trx: TenantDb, owner: RowOwner): Promise<void> {
  await insertSession(trx, owner.userId);
  await insertOpenLink(trx, owner);
  await insertOptIn(trx, owner);
}
