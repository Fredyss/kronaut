import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { CONNECT_TTL_SECONDS } from '../../base/broker/channel-actions.ts';
import { cliRegistration } from '../../base/providers/registration.ts';
import { createSigningKey } from '../../infrastructure/credentials/signing-keys.ts';
import { CommandError } from './errors.ts';
import { writeOperatorEvent } from './operator-events.ts';
import { refuseBesideActive, serverApps } from './provider-app-choice.ts';
import {
  type AppSecrets,
  CLI,
  foreignKeyViolation,
  insertInstanceApp,
  instanceApps,
  lockRegistration,
  type ProviderAppCommandDeps,
  refuseExisting,
  restoreApp,
  sealSecrets,
  uniqueViolation,
} from './provider-app-store.ts';

export interface KeyListing {
  readonly kid: string;
  readonly status: string;
  readonly createdAt: Date;
}

function metadataUrl(provider: string, publicUrl: URL): string {
  const registration = cliRegistration(provider);
  if (registration?.kind !== 'metadata_url') {
    throw new Error(`${provider} does not register by metadata URL`);
  }
  return new URL(`/oauth/${provider}/${registration.document}`, publicUrl).toString();
}

interface KeyedApp {
  readonly id: string;
  readonly provider: string;
}

async function insertKey(
  trx: TenantDb,
  keyring: Keyring,
  app: KeyedApp,
  status: 'next' | 'active',
): Promise<string> {
  const key = createSigningKey(keyring, app.id, app.provider);
  await trx
    .insertInto('provider_app_keys')
    .values({
      ...key,
      public_jwk: JSON.stringify(key.public_jwk),
      provider_app_id: app.id,
      status,
    })
    .execute();
  await writeOperatorEvent(trx, 'cli.signing_key_created', app.id, { kid: key.kid, status });
  return key.kid;
}

async function setKeyActive(
  trx: TenantDb,
  appId: string,
  key: { readonly id: string; readonly kid: string },
  retiredKid: string | null,
): Promise<void> {
  await trx
    .updateTable('provider_app_keys')
    .set({ status: 'active', updated_at: sql<Date>`now()` })
    .where('id', '=', key.id)
    .execute();
  await writeOperatorEvent(trx, 'cli.signing_key_activated', appId, {
    kid: key.kid,
    retired_kid: retiredKid,
  });
}

async function addedActiveKey(trx: TenantDb, keyring: Keyring, app: KeyedApp): Promise<boolean> {
  const keys = await trx
    .selectFrom('provider_app_keys')
    .select(['id', 'kid', 'status'])
    .where('provider_app_id', '=', app.id)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .forUpdate()
    .execute();
  if (keys.some((key) => key.status === 'active')) return false;
  const next = keys.find((key) => key.status === 'next');
  if (next === undefined) await insertKey(trx, keyring, app, 'active');
  else await setKeyActive(trx, app.id, next, null);
  return true;
}

export async function registerMetadataApp(
  deps: ProviderAppCommandDeps & { readonly keyring: Keyring },
  provider: string,
  publicUrl: URL,
): Promise<string> {
  const clientId = metadataUrl(provider, publicUrl);
  const id = await deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const [existing, ...others] = await instanceApps(trx, provider)
      .select(['client_id', 'status'])
      .execute();
    if (existing === undefined) {
      const appId = await insertInstanceApp(trx, provider, clientId);
      await insertKey(trx, deps.keyring, { id: appId, provider }, 'active');
      return appId;
    }
    if (others.length > 0 || existing.client_id !== clientId || existing.status === 'disabled')
      refuseExisting(existing, provider);
    const keyAdded = await addedActiveKey(trx, deps.keyring, { id: existing.id, provider });
    if (existing.status === 'active' && !keyAdded) refuseExisting(existing, provider);
    await restoreApp(trx, existing.id, {});
    if (existing.status !== 'active')
      await writeOperatorEvent(trx, 'cli.provider_app_restored', existing.id, { provider });
    return existing.id;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app registered');
  return id;
}

function clientIdTaken(err: unknown): unknown {
  return uniqueViolation(err) ? new CommandError((m) => m.client_id_taken({})) : err;
}

export async function registerSecretApp(
  deps: ProviderAppCommandDeps & { readonly keyring: Keyring },
  provider: string,
  clientId: string,
  secrets: string | AppSecrets,
): Promise<string> {
  const given = typeof secrets === 'string' ? { clientSecret: secrets } : secrets;
  const register = deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const apps = await serverApps(trx, provider);
    const taken = apps.find((app) => app.client_id === clientId);
    refuseBesideActive(apps, taken, provider);
    refuseExisting(taken ?? apps.find((app) => app.status === 'active'), provider);
    const appId = await insertInstanceApp(trx, provider, clientId);
    await trx
      .updateTable('provider_apps')
      .set(sealSecrets(deps.keyring, { id: appId, provider }, given))
      .where('id', '=', appId)
      .execute();
    return appId;
  });
  const id = await register.catch((err: unknown) => {
    throw clientIdTaken(err);
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app registered');
  return id;
}

export async function createKey(
  deps: ProviderAppCommandDeps & { readonly keyring: Keyring },
  appId: string,
): Promise<string> {
  const kid = await deps.db.withActor(CLI, async (trx) => {
    const app = await trx
      .selectFrom('provider_apps')
      .select('provider')
      .where('id', '=', appId)
      .executeTakeFirst();
    if (app === undefined) throw new CommandError((m) => m.provider_app_not_found({}));
    return await insertKey(trx, deps.keyring, { id: appId, provider: app.provider }, 'next');
  });
  deps.logger.info({ providerAppId: appId, kid }, 'signing key created as next');
  return kid;
}

export async function activateKey(
  deps: ProviderAppCommandDeps,
  appId: string,
  kid: string,
): Promise<void> {
  await deps.db.withActor(CLI, async (trx) => {
    const key = await trx
      .selectFrom('provider_app_keys')
      .select(['id', 'status'])
      .where('provider_app_id', '=', appId)
      .where('kid', '=', kid)
      .forUpdate()
      .executeTakeFirst();
    if (key === undefined) throw new CommandError((m) => m.key_not_found({}));
    const status = key.status;
    if (status !== 'next') {
      throw new CommandError((m) => m.key_not_next({ status }));
    }
    const retired = await trx
      .updateTable('provider_app_keys')
      .set({ status: 'retiring', updated_at: sql<Date>`now()` })
      .where('provider_app_id', '=', appId)
      .where('status', '=', 'active')
      .returning('kid')
      .executeTakeFirst();
    await setKeyActive(trx, appId, { id: key.id, kid }, retired?.kid ?? null);
  });
  deps.logger.info({ providerAppId: appId, kid }, 'signing key activated');
}

export async function deleteKey(
  deps: ProviderAppCommandDeps,
  appId: string,
  kid: string,
): Promise<void> {
  try {
    await deps.db.withActor(CLI, async (trx) => {
      const key = await trx
        .selectFrom('provider_app_keys')
        .select([
          'id',
          'status',
          sql<boolean>`updated_at > now() - make_interval(secs => ${CONNECT_TTL_SECONDS})`.as(
            'recent',
          ),
        ])
        .where('provider_app_id', '=', appId)
        .where('kid', '=', kid)
        .forUpdate()
        .executeTakeFirst();
      if (key === undefined) throw new CommandError((m) => m.key_not_found({}));
      if (key.status === 'active') throw new CommandError((m) => m.key_active({}));
      if (key.status === 'retiring' && key.recent) {
        const count = CONNECT_TTL_SECONDS / 60;
        throw new CommandError((m) => m.key_recently_retired({ kid, count }));
      }
      await trx.deleteFrom('provider_app_keys').where('id', '=', key.id).execute();
      await writeOperatorEvent(trx, 'cli.signing_key_deleted', appId, { kid });
    });
  } catch (err) {
    if (foreignKeyViolation(err)) {
      throw new CommandError((m) => m.key_in_use({ kid }));
    }
    throw err;
  }
  deps.logger.info({ providerAppId: appId, kid }, 'signing key deleted');
}

export async function listKeys(deps: ProviderAppCommandDeps, appId: string): Promise<KeyListing[]> {
  const rows = await deps.db.withActor(CLI, (trx) =>
    trx
      .selectFrom('provider_app_keys')
      .select(['kid', 'status', 'created_at'])
      .where('provider_app_id', '=', appId)
      .orderBy('created_at')
      .orderBy('id')
      .execute(),
  );
  return rows.map((row) => ({ kid: row.kid, status: row.status, createdAt: row.created_at }));
}

export const REVIEW_STATES = [
  'unknown',
  'development',
  'in_review',
  'approved',
  'limited',
] as const;
export type ReviewState = (typeof REVIEW_STATES)[number];

export async function setReviewState(
  deps: ProviderAppCommandDeps,
  provider: string,
  state: ReviewState,
): Promise<string> {
  const id = await deps.db.withActor(CLI, async (trx) => {
    const row = await trx
      .updateTable('provider_apps')
      .set({ review_state: state })
      .where('provider', '=', provider)
      .where('instance_host', '=', '')
      .where('workspace_id', 'is', null)
      .where('status', '=', 'active')
      .returning('id')
      .executeTakeFirst();
    if (row === undefined) throw new CommandError((m) => m.provider_app_missing({ provider }));
    await writeOperatorEvent(trx, 'cli.provider_app_review_set', row.id, {
      provider,
      review_state: state,
    });
    return row.id;
  });
  deps.logger.info(
    { providerAppId: id, provider, reviewState: state },
    'provider app review state set',
  );
  return id;
}
