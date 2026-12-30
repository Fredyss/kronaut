import type { Keyring } from '@kronaut/credentials';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { sealAppSecret, sealBotToken } from '../../infrastructure/credentials/credential-store.ts';
import { CommandError } from './errors.ts';
import { writeOperatorEvent } from './operator-events.ts';

export const CLI: Actor = { kind: 'cli' };

export interface ProviderAppCommandDeps {
  readonly db: Database;
  readonly logger: Logger;
}

function hasCode(err: unknown, code: string): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === code;
}

export function foreignKeyViolation(err: unknown): boolean {
  return hasCode(err, '23503');
}

export function uniqueViolation(err: unknown): boolean {
  return hasCode(err, '23505');
}

export interface ServerApp {
  readonly id: string;
  readonly client_id: string;
  readonly status: string;
}

export function instanceApps(trx: TenantDb, provider: string) {
  return trx
    .selectFrom('provider_apps')
    .select('id')
    .where('provider', '=', provider)
    .where('instance_host', '=', '')
    .where('workspace_id', 'is', null);
}

export async function lockRegistration(trx: TenantDb, provider: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`provider_app_register:${provider}`}, 0))`.execute(
    trx,
  );
}

export function refuseExisting(existing: ServerApp | undefined, provider: string): void {
  if (existing === undefined) return;
  const { id, client_id: clientId, status } = existing;
  throw new CommandError((m) =>
    status === 'disabled'
      ? m.provider_app_off({ provider, clientId })
      : m.provider_app_exists({ provider, id, clientId }),
  );
}

export async function insertInstanceApp(
  trx: TenantDb,
  provider: string,
  clientId: string,
): Promise<string> {
  const row = await trx
    .insertInto('provider_apps')
    .values({ provider, instance_host: '', client_id: clientId })
    .returning('id')
    .executeTakeFirstOrThrow();
  await writeOperatorEvent(trx, 'cli.provider_app_registered', row.id, {
    provider,
    client_id: clientId,
  });
  return row.id;
}

export interface AppSecrets {
  readonly clientSecret: string;
  readonly botToken?: string;
}

type SealedColumns = ReturnType<typeof sealAppSecret> & Partial<ReturnType<typeof sealBotToken>>;

export function sealSecrets(
  keyring: Keyring,
  app: { readonly id: string; readonly provider: string },
  { clientSecret, botToken }: AppSecrets,
): SealedColumns {
  return {
    ...sealAppSecret(keyring, app.id, app.provider, clientSecret),
    ...(botToken === undefined ? {} : sealBotToken(keyring, app.id, app.provider, botToken)),
  };
}

export async function restoreApp(
  trx: TenantDb,
  appId: string,
  sealed: Partial<SealedColumns>,
): Promise<void> {
  await trx
    .updateTable('provider_apps')
    .set({ ...sealed, status: 'active' })
    .where('id', '=', appId)
    .execute();
  await trx
    .updateTable('provider_app_incidents')
    .set({ resolved_at: sql<Date>`now()` })
    .where('provider_app_id', '=', appId)
    .where('kind', '=', 'app_credentials_invalid')
    .where('resolved_at', 'is', null)
    .execute();
}
