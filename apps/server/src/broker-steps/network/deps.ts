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

export interface NetworkDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

const SYSTEM: Actor = { kind: 'system' };

export function inWorkspace<T>(
  { db }: Pick<NetworkDeps, 'db'>,
  workspaceId: string,
  run: (trx: TenantDb) => Promise<T>,
): Promise<T> {
  return db.withTenant(workspaceId, SYSTEM, run);
}

export function networkContext(
  deps: NetworkDeps,
  entry: ProviderEntry,
  signal: AbortSignal,
  limitMs: number = PROVIDER_EGRESS.timeoutMs,
) {
  return createBaseContext(
    entry,
    secretFreeLogger(deps.logger.child({ provider: entry.manifest.id })),
    AbortSignal.any([signal, AbortSignal.timeout(limitMs)]),
    deps.now,
  );
}
