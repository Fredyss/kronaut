import { ProviderFailure } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { sealAppSecret } from '../../infrastructure/credentials/credential-store.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { auditBrokenApp } from './audit/system-audit.ts';
import { type ChannelRouteDeps, providerContext, redirectUri, SYSTEM } from './deps.ts';

const REGISTRATIONS_PER_HOUR = 10;
const REGISTRATION_WINDOW_SECONDS = 60 * 60;
const CLIENT_NAME = 'Kronaut';

export function registrationBucketKey(workspaceId: string): string {
  return `endpoint:provider_app_register:${workspaceId}`;
}

interface InstanceApp {
  readonly provider: string;
  readonly instanceHost: string;
  readonly redirectUri: string;
}

async function selectInstanceAppId(trx: TenantDb, app: InstanceApp): Promise<string | null> {
  const row = await trx
    .selectFrom('provider_apps')
    .select('id')
    .where('provider', '=', app.provider)
    .where('instance_host', '=', app.instanceHost)
    .where('redirect_uri', '=', app.redirectUri)
    .where('status', '=', 'active')
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
  return row?.id ?? null;
}

function takeRegistration(trx: TenantDb, workspaceId: string): Promise<boolean> {
  return takeWindowQuota(trx, {
    key: registrationBucketKey(workspaceId),
    capacity: REGISTRATIONS_PER_HOUR,
    windowSeconds: REGISTRATION_WINDOW_SECONDS,
  });
}

interface NewInstanceApp extends InstanceApp {
  readonly clientId: string;
  readonly clientSecret: string;
}

async function insertInstanceApp(
  trx: TenantDb,
  keyring: Keyring,
  app: NewInstanceApp,
): Promise<string> {
  const { rows } = await sql<{ id: string }>`select uuidv7() as id`.execute(trx);
  const id = rows[0]?.id;
  if (id === undefined) throw new Error('uuidv7() returned no row');
  await trx
    .insertInto('provider_apps')
    .values({
      id,
      provider: app.provider,
      instance_host: app.instanceHost,
      redirect_uri: app.redirectUri,
      client_id: app.clientId,
      ...sealAppSecret(keyring, id, app.provider, app.clientSecret),
    })
    .execute();
  return id;
}

export async function instanceAppId(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  target: { readonly entry: ProviderEntry; readonly workspaceId: string; readonly host: string },
): Promise<string> {
  const provider = target.entry.manifest.id;
  const wanted = { provider, instanceHost: target.host, redirectUri: redirectUri(deps, provider) };
  const existing = await ctx.tenant((trx) => selectInstanceAppId(trx, wanted));
  if (existing !== null) return existing;
  const { registerApp } = target.entry.runtime;
  if (registerApp === undefined)
    throw new ProviderFailure({ kind: 'app_config', code: 'register_app_missing' });
  if (!(await ctx.tenant((trx) => takeRegistration(trx, target.workspaceId)))) {
    throw new HttpError('rate_limited', 'Too many servers were set up recently. Try again later.');
  }
  const registered = await registerApp.call(
    target.entry.runtime,
    providerContext(deps, target.entry, ctx),
    { instanceHost: target.host, redirectUri: wanted.redirectUri, clientName: CLIENT_NAME },
  );
  const id = await ctx.tenant((trx) =>
    insertInstanceApp(trx, deps.keyring, {
      ...wanted,
      clientId: registered.clientId,
      clientSecret: registered.clientSecret,
    }),
  );
  ctx.logger.info({ providerAppId: id, provider }, 'instance provider app registered');
  return id;
}

export async function markAppMisconfigured(
  db: Database,
  target: {
    readonly appId: string;
    readonly workspaceId: string;
    readonly code: string;
    readonly requestId: string;
  },
): Promise<void> {
  const { appId, workspaceId, code, requestId } = target;
  await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const flipped = await trx
      .updateTable('provider_apps')
      .set({ status: 'misconfigured' })
      .where('id', '=', appId)
      .where((eb) => eb.or([eb('instance_host', '<>', ''), eb('workspace_id', '=', workspaceId)]))
      .where('status', '=', 'active')
      .returning('id')
      .executeTakeFirst();
    if (flipped === undefined) return;
    await auditBrokenApp(trx, {
      workspaceId,
      surface: 'ui',
      appId,
      errorCode: code,
      requestId,
    });
  });
}
