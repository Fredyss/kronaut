import type { Keyring } from '@kronaut/credentials';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { sealAppSecret, sealBotToken } from '../../infrastructure/credentials/credential-store.ts';
import { CommandError } from './errors.ts';

export const CLI: Actor = { kind: 'cli' };

export interface ProviderAppCommandDeps {
  readonly db: Database;
  readonly logger: Logger;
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

export function refuseExisting(
  existing: { readonly id: string } | undefined,
  provider: string,
): void {
  if (existing === undefined) return;
  const id = existing.id;
  throw new CommandError((m) => m.provider_app_exists({ provider, id }));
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
