import { ProviderFailure } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { auditBrokenApp } from '../../access/channels/audit/system-audit.ts';
import { loggable } from '../../access/channels/connect-failure.ts';
import { selectInstanceAppId } from '../../access/channels/workspace-apps/store.ts';
import { holdSecret } from '../../base/broker/secrets.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { sealAppSecret } from '../../infrastructure/credentials/credential-store.ts';

const CLIENT_NAME = 'Kronaut';

export interface InstanceTarget {
  readonly entry: ProviderEntry;
  readonly workspaceId: string;
  readonly host: string;
  readonly redirectUri: string;
}

interface NewInstanceApp extends InstanceTarget {
  readonly clientId: string;
  readonly clientSecret: string;
}

async function insertInstanceApp(
  trx: TenantDb,
  { keyring }: NetworkDeps,
  app: NewInstanceApp,
): Promise<string> {
  const { rows } = await sql<{ id: string }>`select uuidv7() as id`.execute(trx);
  const id = rows[0]?.id;
  if (id === undefined) throw new Error('uuidv7() returned no row');
  const provider = app.entry.manifest.id;
  await trx
    .insertInto('provider_apps')
    .values({
      id,
      provider,
      instance_host: app.host,
      redirect_uri: app.redirectUri,
      client_id: app.clientId,
      ...sealAppSecret(keyring, id, provider, app.clientSecret),
    })
    .execute();
  return id;
}

export async function registeredAppId(
  deps: NetworkDeps,
  { entry, workspaceId, host, redirectUri }: InstanceTarget,
): Promise<string | null> {
  const app = { provider: entry.manifest.id, instanceHost: host, redirectUri };
  return await inWorkspace(deps, workspaceId, (trx) => selectInstanceAppId(trx, app));
}

export async function registerInstanceApp(
  deps: NetworkDeps,
  target: InstanceTarget,
  signal: AbortSignal,
): Promise<string> {
  const { entry, workspaceId, host, redirectUri } = target;
  const { runtime } = entry;
  if (runtime.registerApp === undefined) {
    throw new ProviderFailure({ kind: 'app_config', code: 'register_app_missing' });
  }
  const registered = await runtime.registerApp(networkContext(deps, entry, signal), {
    instanceHost: host,
    redirectUri,
    clientName: CLIENT_NAME,
  });
  holdSecret(registered.clientSecret);
  const id = await inWorkspace(deps, workspaceId, (trx) =>
    insertInstanceApp(trx, deps, { ...target, ...registered }),
  );
  deps.logger.info({ providerAppId: id, provider: entry.manifest.id }, 'instance app registered');
  return id;
}

// An instance app that serves every workspace is the operator's, so one workspace's connect doesn't switch it off.
export async function markAppMisconfigured(
  deps: NetworkDeps,
  target: {
    readonly appId: string;
    readonly workspaceId: string;
    readonly code: string;
    readonly requestId: string;
  },
): Promise<void> {
  const { appId, workspaceId, requestId } = target;
  const errorCode = loggable(target.code);
  await inWorkspace(deps, workspaceId, async (trx) => {
    const flipped = await trx
      .updateTable('provider_apps')
      .set({ status: 'misconfigured' })
      .where('id', '=', appId)
      .where((eb) => eb.or([eb('instance_host', '<>', ''), eb('workspace_id', '=', workspaceId)]))
      .where('status', '=', 'active')
      .returning('id')
      .executeTakeFirst();
    if (flipped === undefined) return;
    await auditBrokenApp(trx, { workspaceId, surface: 'ui', appId, errorCode, requestId });
  });
}
