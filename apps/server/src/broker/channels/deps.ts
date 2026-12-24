import type { ProviderApp } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { secretFreeLogger } from '../../base/broker/secrets.ts';
import {
  createBaseContext,
  PROVIDER_EGRESS,
  type ProviderEntry,
  type ProviderRegistry,
} from '../../base/providers/providers.ts';
import {
  loadProviderApp,
  type SigningKeyRequest,
} from '../../infrastructure/credentials/credential-store.ts';

export interface ChannelDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

const SYSTEM: Actor = { kind: 'system' };

export function inWorkspace<T>(
  { db }: Pick<ChannelDeps, 'db'>,
  workspaceId: string,
  run: (trx: TenantDb) => Promise<T>,
): Promise<T> {
  return db.withTenant(workspaceId, SYSTEM, run);
}

export function networkContext(deps: ChannelDeps, entry: ProviderEntry, signal: AbortSignal) {
  return createBaseContext(
    entry,
    secretFreeLogger(deps.logger.child({ provider: entry.manifest.id })),
    AbortSignal.any([signal, AbortSignal.timeout(PROVIDER_EGRESS.timeoutMs)]),
    deps.now,
  );
}

export async function activeApp(
  deps: ChannelDeps,
  target: { readonly workspaceId: string; readonly appId: string },
  keys: SigningKeyRequest,
): Promise<ProviderApp | null> {
  const { keyring, publicBaseUrl } = deps;
  const stored = await inWorkspace(deps, target.workspaceId, (trx) =>
    loadProviderApp(trx, keyring, { id: target.appId }, { publicBaseUrl, keys }),
  );
  if (stored === null || stored.status !== 'active' || stored.signingKeyMissing) return null;
  return stored.app;
}

// A connect can wait 15 minutes for a choice, and the app can be switched off meanwhile. The lock holds that off
// until the channel is saved.
export async function appStillActive(trx: TenantDb, appId: string): Promise<boolean> {
  const row = await trx
    .selectFrom('provider_apps')
    .select('id')
    .where('id', '=', appId)
    .where('status', '=', 'active')
    .forShare()
    .executeTakeFirst();
  return row !== undefined;
}
