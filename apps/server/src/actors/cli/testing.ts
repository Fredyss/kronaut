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
const MARK_RESTORED = /CREATE (?:OR REPLACE )?FUNCTION instance_mark_restored\(\)[\s\S]*?END \$\$;/;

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

const DROP_PAUSE = `
  DROP TRIGGER trg_restore_pause_guard ON public.webhook_endpoints;
  DROP FUNCTION public.restore_pause_webhooks();
  ALTER TABLE public.webhook_endpoints DROP COLUMN paused_at;
  DROP TRIGGER trg_restore_pause_guard ON public.access_grants;
  DROP TRIGGER trg_restore_pause_guard ON public.standing_approvals;
  DROP FUNCTION public.restore_pause_access(), public.trg_restore_pause_guard();
  DROP FUNCTION public.access_grant_live(uuid, uuid), public.access_grant_ended(uuid, uuid);
  ALTER TABLE public.access_grants DROP COLUMN paused_at;
  ALTER TABLE public.standing_approvals DROP COLUMN paused_at;`;

// Takes the schema back to before the restore pause (ADR-0111), so a test can migrate it again.
export async function beforePause(): Promise<string> {
  const found = MARK_RESTORED.exec(await migrationSql('restore_ends_review_links'));
  if (found === null) throw new Error('the review link migration has no instance_mark_restored');
  return `${DROP_PAUSE}\n${found[0].replace('FUNCTION ', 'FUNCTION public.')}`;
}

export interface LinkOwner {
  readonly workspaceId: string;
  readonly userId: string;
}

export async function insertKey(trx: TenantDb, { workspaceId, userId }: LinkOwner): Promise<void> {
  await trx
    .insertInto('access_grants')
    .values({
      workspace_id: workspaceId,
      kind: 'api_key',
      name: 'Agent',
      sponsor_user_id: userId,
      scopes: ['posts:read'],
    })
    .execute();
}

export async function insertHook(trx: TenantDb, { workspaceId, userId }: LinkOwner): Promise<void> {
  const sealed = randomBytes(16);
  await trx
    .insertInto('webhook_endpoints')
    .values({
      workspace_id: workspaceId,
      url: 'https://hooks.example.test/a',
      events: ['post.approved'],
      secret_ciphertext: sealed,
      secret_nonce: sealed,
      secret_wrapped_dek: sealed,
      kek_version: 1,
      created_by_user_id: userId,
    })
    .execute();
}

export async function insertOpenLink(
  trx: TenantDb,
  { workspaceId, userId }: LinkOwner,
): Promise<void> {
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
