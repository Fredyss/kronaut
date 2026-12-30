import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import type { NewPasskey } from '../../../infrastructure/passkeys/new-passkey.ts';

export interface FoundPasskey {
  readonly userId: string;
  readonly publicKey: Buffer;
}

export async function lookupPasskey(
  trx: TenantDb,
  credentialId: Buffer,
): Promise<FoundPasskey | null> {
  const { rows } = await sql<{ user_id: string; public_key: Buffer }>`
    select user_id, public_key from auth_lookup_passkey(${credentialId})
  `.execute(trx);
  const row = rows[0];
  return row === undefined ? null : { userId: row.user_id, publicKey: row.public_key };
}

// A passkey counts only for the host it was made for (ADR-0098); the others still mean that there is a second factor.
export async function countPasskeys(
  trx: TenantDb,
  userId: string,
  rpId: string,
): Promise<{ readonly counting: number; readonly stale: number }> {
  const { counting, all } = await trx
    .selectFrom('user_passkeys')
    .select((eb) => [
      eb.fn.countAll<string>().filterWhere('rp_id', '=', rpId).as('counting'),
      eb.fn.countAll<string>().as('all'),
    ])
    .where('user_id', '=', userId)
    .executeTakeFirstOrThrow();
  return { counting: Number(counting), stale: Number(all) - Number(counting) };
}

export interface StoredPasskey {
  readonly id: string;
  readonly publicKey: Buffer;
  readonly counter: number;
  readonly synced: boolean;
}

export async function readPasskey(
  trx: TenantDb,
  {
    userId,
    credentialId,
    rpId,
  }: Readonly<Record<'userId' | 'rpId', string>> & {
    readonly credentialId: Buffer;
  },
): Promise<StoredPasskey | null> {
  const row = await trx
    .selectFrom('user_passkeys')
    .select(['id', 'public_key', 'sign_count', 'synced'])
    .where('user_id', '=', userId)
    .where('credential_id', '=', credentialId)
    .where('rp_id', '=', rpId)
    .executeTakeFirst();
  if (row === undefined) return null;
  const { id, public_key: publicKey, sign_count: counter, synced } = row;
  return { id, publicKey, counter: Number(counter), synced };
}

export async function countingPasskeys(trx: TenantDb, userId: string, rpId: string) {
  return await trx
    .selectFrom('user_passkeys')
    .select(['credential_id', 'transports'])
    .where('user_id', '=', userId)
    .where('rp_id', '=', rpId)
    .orderBy('id')
    .execute();
}

// Null when anyone already has a passkey with this id.
export async function storePasskey(
  trx: TenantDb,
  { userId, rpId, name }: Readonly<Record<'userId' | 'rpId' | 'name', string>>,
  passkey: NewPasskey,
): Promise<string | null> {
  const row = await trx
    .insertInto('user_passkeys')
    .values({
      ...{ user_id: userId, rp_id: rpId, name },
      credential_id: passkey.credentialId,
      public_key: passkey.publicKey,
      algorithm: passkey.algorithm,
      sign_count: String(passkey.counter),
      synced: passkey.synced,
      backed_up: passkey.backedUp,
      transports: [...passkey.transports],
    })
    .onConflict((oc) => oc.column('credential_id').doNothing())
    .returning('id')
    .executeTakeFirst();
  return row?.id ?? null;
}

export async function listPasskeys(trx: TenantDb, userId: string) {
  return await trx
    .selectFrom('user_passkeys')
    .select(['id', 'name', 'rp_id', 'synced', 'created_at', 'last_used_at'])
    .where('user_id', '=', userId)
    .orderBy('id')
    .execute();
}

export async function hostOfPasskey(
  trx: TenantDb,
  { userId, id }: Readonly<Record<'userId' | 'id', string>>,
): Promise<string | null> {
  const row = await trx
    .selectFrom('user_passkeys')
    .select('rp_id')
    .where('user_id', '=', userId)
    .where('id', '=', id)
    .executeTakeFirst();
  return row?.rp_id ?? null;
}

export async function renamePasskey(trx: TenantDb, id: string, name: string): Promise<void> {
  await trx.updateTable('user_passkeys').set({ name }).where('id', '=', id).execute();
}

export async function deletePasskey(trx: TenantDb, id: string): Promise<void> {
  await trx.deleteFrom('user_passkeys').where('id', '=', id).execute();
}

export async function storeUse(
  trx: TenantDb,
  id: string,
  used: {
    readonly counter: number;
    readonly backedUp: boolean;
    readonly now: Temporal.Instant;
  },
): Promise<void> {
  await trx
    .updateTable('user_passkeys')
    .set({
      sign_count: String(used.counter),
      backed_up: used.backedUp,
      last_used_at: toDate(used.now),
    })
    .where('id', '=', id)
    .execute();
}
