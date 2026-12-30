import type { ProviderApp } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import {
  loadProviderApp,
  type SigningKeyRequest,
} from '../../infrastructure/credentials/credential-store.ts';

export async function activeApp(
  deps: NetworkDeps,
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
