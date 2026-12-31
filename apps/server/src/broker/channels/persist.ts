import { randomUUID } from 'node:crypto';
import { type ConnectedAccount, type CredentialKind, toDateOrNull } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { profileText } from '../../base/providers/profile-text.ts';
import { channelReconnectedEvent } from '../../identity/webhooks/channel-events.ts';
import { writeWebhookEvent } from '../../identity/webhooks/events.ts';
import { saveCredential } from '../../infrastructure/credentials/credential-store.ts';
import { readAgain } from '../../records/audience/reconnected.ts';

interface Connection {
  readonly workspaceId: string;
  readonly userId: string;
  readonly provider: string;
  readonly providerAppId: string;
  readonly clientKeyId: string | null;
  readonly credentialKind: CredentialKind;
  readonly account: ConnectedAccount<unknown>;
  readonly requestId: string;
}

interface Existing {
  readonly id: string;
  readonly status: string;
}

async function findAccount(trx: TenantDb, input: Connection): Promise<Existing | undefined> {
  return await trx
    .selectFrom('social_accounts')
    .select(['id', 'status'])
    .where('workspace_id', '=', input.workspaceId)
    .where('provider', '=', input.provider)
    .where('provider_account_id', '=', input.account.providerAccountId)
    .forUpdate()
    .executeTakeFirst();
}

async function upsertAccount(
  trx: TenantDb,
  input: Connection,
): Promise<{ id: string; previous: string | null; changedAt: Date }> {
  const { account } = input;
  const fields = {
    handle: account.handle === undefined ? null : profileText(account.handle),
    display_name: profileText(account.displayName),
    profile_url: account.profileUrl ?? null,
    provider_subject_id: account.subjectId ?? null,
    account_kind: account.accountKind,
    provider_app_id: input.providerAppId,
    access_expires_at: toDateOrNull(account.accessExpiresAt),
    refresh_expires_at: toDateOrNull(account.refreshExpiresAt),
    ...(account.capabilities === undefined
      ? {}
      : { capabilities: JSON.stringify(account.capabilities) }),
  };
  let existing = await findAccount(trx, input);
  if (existing === undefined) {
    const inserted = await trx
      .insertInto('social_accounts')
      .values({
        workspace_id: input.workspaceId,
        provider: input.provider,
        provider_account_id: account.providerAccountId,
        ...fields,
      })
      .onConflict((oc) =>
        oc.columns(['workspace_id', 'provider', 'provider_account_id']).doNothing(),
      )
      .returning(['id', 'status_changed_at'])
      .executeTakeFirst();
    if (inserted !== undefined) {
      return { id: inserted.id, previous: null, changedAt: inserted.status_changed_at };
    }
    existing = await findAccount(trx, input);
    if (existing === undefined) throw new Error('social account vanished during connect');
  }
  const changed = existing.status !== 'active';
  const updated = await trx
    .updateTable('social_accounts')
    .set({
      ...fields,
      status: 'active',
      status_reason: null,
      ...(changed ? { status_changed_at: sql<Date>`now()` } : {}),
    })
    .where('workspace_id', '=', input.workspaceId)
    .where('id', '=', existing.id)
    .returning(['id', 'status_changed_at'])
    .executeTakeFirstOrThrow();
  return { id: updated.id, previous: existing.status, changedAt: updated.status_changed_at };
}

const CREDENTIAL_INCIDENTS = [
  'auth_revoked',
  'auth_expiring',
  'auth_expired',
  'refresh_token_lost',
];

async function persistConnection(
  trx: TenantDb,
  keyring: Keyring,
  input: Connection,
): Promise<string> {
  const { workspaceId, account } = input;
  const { id, previous, changedAt } = await upsertAccount(trx, input);
  await saveCredential(trx, keyring, {
    workspaceId,
    socialAccountId: id,
    kind: input.credentialKind,
    value: account.credentials,
    grantedScopes: account.grantedScopes,
    accessExpiresAt: account.accessExpiresAt,
    refreshExpiresAt: account.refreshExpiresAt,
    clientKeyId: input.clientKeyId,
  });
  if (previous !== null) {
    await trx
      .updateTable('channel_incidents')
      .set({ resolved_at: sql<Date>`now()` })
      .where('workspace_id', '=', workspaceId)
      .where('social_account_id', '=', id)
      .where('kind', 'in', CREDENTIAL_INCIDENTS)
      .where('resolved_at', 'is', null)
      .execute();
    await readAgain(trx, { workspaceId, accountId: id });
  }
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      actor_kind: 'user',
      actor_id: input.userId,
      surface: 'ui',
      action: previous === null ? 'channel.connected' : 'channel.reconnected',
      resource_kind: 'social_account',
      resource_id: id,
      social_account_ids: [id],
      outcome: 'ok',
      correlation_id: randomUUID(),
      request_id: input.requestId,
    })
    .execute();
  if (previous === 'needs_reauth') {
    await writeWebhookEvent(
      trx,
      channelReconnectedEvent(
        workspaceId,
        Temporal.Instant.fromEpochMilliseconds(changedAt.getTime()),
        {
          social_account_id: id,
          provider: input.provider,
        },
      ),
    );
  }
  return id;
}

type ConnectionTarget = Omit<Connection, 'account'>;

export async function persistConnections(
  trx: TenantDb,
  keyring: Keyring,
  target: ConnectionTarget,
  accounts: readonly ConnectedAccount<unknown>[],
): Promise<string[]> {
  const ids: string[] = [];
  for (const account of accounts) {
    ids.push(await persistConnection(trx, keyring, { ...target, account }));
  }
  return ids;
}
