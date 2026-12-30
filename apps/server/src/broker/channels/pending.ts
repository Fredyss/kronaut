import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { CONNECT_TTL_SECONDS } from '../../base/broker/channel-actions.ts';
import type { NetworkDeps } from '../../broker-steps/network/deps.ts';
import { openValue, sealValue } from '../../infrastructure/credentials/credential-seal.ts';

const TOKEN_BYTES = 32;
const TTL_SECONDS = { callback: CONNECT_TTL_SECONDS, choice: 900 } as const;

type Step = keyof typeof TTL_SECONDS;

export interface PendingConnect {
  readonly step: Step;
  readonly workspaceId: string;
  readonly userId: string;
  readonly sessionHash: string | null;
  readonly provider: string;
  readonly providerAppId: string;
  readonly clientKeyId: string | null;
  readonly content: unknown;
}

export interface PendingRef {
  readonly step: Step;
  readonly workspaceId: string;
  readonly token: string;
}

export function newToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

export function tokenHash(token: string): Buffer {
  return createHash('sha256').update(token, 'utf8').digest();
}

const COLUMNS = [
  'id',
  'step',
  'workspace_id',
  'user_id',
  'session_hash',
  'provider',
  'provider_app_id',
  'client_key_id',
  'ciphertext',
  'nonce',
  'wrapped_dek',
  'kek_version',
  'aad_v',
] as const;

// The token itself is never stored, so the table can't be used to finish someone's connect.
export async function keepPending(
  trx: TenantDb,
  { keyring }: Pick<NetworkDeps, 'keyring'>,
  token: string,
  pending: PendingConnect,
): Promise<void> {
  const { step, workspaceId, provider, sessionHash } = pending;
  const id = randomUUID();
  await trx
    .insertInto('channel_connects')
    .values({
      workspace_id: workspaceId,
      id,
      step,
      token_hash: tokenHash(token),
      user_id: pending.userId,
      session_hash: sessionHash === null ? null : Buffer.from(sessionHash, 'hex'),
      provider,
      provider_app_id: pending.providerAppId,
      client_key_id: pending.clientKeyId,
      ...sealValue(keyring, { credentialId: id, workspaceId, provider }, pending.content),
      expires_at: sql<Date>`now() + make_interval(secs => ${TTL_SECONDS[step]})`,
    })
    .execute();
}

function opened(
  { keyring }: Pick<NetworkDeps, 'keyring'>,
  row: Awaited<ReturnType<typeof readRow>>,
): PendingConnect | null {
  if (row === undefined) return null;
  return {
    step: row.step as Step,
    workspaceId: row.workspace_id,
    userId: row.user_id,
    sessionHash: row.session_hash?.toString('hex') ?? null,
    provider: row.provider,
    providerAppId: row.provider_app_id,
    clientKeyId: row.client_key_id,
    content: openValue(keyring, row.workspace_id, row),
  };
}

function readRow(trx: TenantDb, ref: PendingRef) {
  return trx
    .selectFrom('channel_connects')
    .select(COLUMNS)
    .where('workspace_id', '=', ref.workspaceId)
    .where('step', '=', ref.step)
    .where('token_hash', '=', tokenHash(ref.token))
    .where('expires_at', '>', sql<Date>`now()`)
    .executeTakeFirst();
}

export async function readPending(
  trx: TenantDb,
  deps: Pick<NetworkDeps, 'keyring'>,
  ref: PendingRef,
): Promise<PendingConnect | null> {
  return opened(deps, await readRow(trx, ref));
}

// A row works once: of two calls at the same time, only one gets it.
export async function takePending(
  trx: TenantDb,
  deps: Pick<NetworkDeps, 'keyring'>,
  ref: PendingRef,
): Promise<PendingConnect | null> {
  const row = await trx
    .deleteFrom('channel_connects')
    .where('workspace_id', '=', ref.workspaceId)
    .where('step', '=', ref.step)
    .where('token_hash', '=', tokenHash(ref.token))
    .where('expires_at', '>', sql<Date>`now()`)
    .returning(COLUMNS)
    .executeTakeFirst();
  return opened(deps, row);
}
