import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import type { ProviderState } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';

const SYSTEM: Actor = { kind: 'system' };
const STATE_BYTES = 32;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const CIPHER = 'aes-256-gcm';

export const STATE_TTL_SECONDS = 600;

const PendingRecordSchema = z.object({
  workspace_id: z.string(),
  user_id: z.string(),
  session_hash: z.string(),
  provider: z.string(),
  provider_app_id: z.string(),
  client_key_id: z.string().nullable().default(null),
  pending: z.string(),
});
export type PendingRecord = z.output<typeof PendingRecordSchema>;

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function newState(): string {
  return randomBytes(STATE_BYTES).toString('base64url');
}

export function stateKey(state: string): string {
  return `oauth:${sha256Hex(state)}`;
}

export function sealPending(key: Uint8Array, kvKey: string, pending: ProviderState): string {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv(CIPHER, key, nonce, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(kvKey, 'utf8'));
  const plaintext = Buffer.from(JSON.stringify(pending), 'utf8');
  try {
    const body = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);
    return Buffer.concat([nonce, body]).toString('base64url');
  } finally {
    plaintext.fill(0);
  }
}

function isState(value: unknown): value is ProviderState {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function openPending(key: Uint8Array, kvKey: string, sealed: string): ProviderState | null {
  const raw = Buffer.from(sealed, 'base64url');
  if (raw.length < NONCE_BYTES + TAG_BYTES) return null;
  const nonce = raw.subarray(0, NONCE_BYTES);
  const body = raw.subarray(NONCE_BYTES, raw.length - TAG_BYTES);
  const tag = raw.subarray(raw.length - TAG_BYTES);
  let plaintext: Buffer;
  try {
    const decipher = createDecipheriv(CIPHER, key, nonce, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(kvKey, 'utf8'));
    decipher.setAuthTag(tag);
    plaintext = Buffer.concat([decipher.update(body), decipher.final()]);
  } catch {
    return null;
  }
  try {
    const value: unknown = JSON.parse(plaintext.toString('utf8'));
    return isState(value) ? value : null;
  } catch {
    return null;
  } finally {
    plaintext.fill(0);
  }
}

export async function selectAppId(trx: TenantDb, provider: string): Promise<string | null> {
  const rows = await trx
    .selectFrom('provider_apps')
    .select('id')
    .where('provider', '=', provider)
    .where('status', '=', 'active')
    .where('instance_host', '=', '')
    .where('workspace_id', 'is', null)
    .limit(2)
    .execute();
  const [only] = rows;
  return rows.length === 1 && only !== undefined ? only.id : null;
}

export async function storePending(
  trx: TenantDb,
  kvKey: string,
  record: PendingRecord,
): Promise<void> {
  await trx
    .insertInto('ephemeral_kv')
    .values({
      key: kvKey,
      value: JSON.stringify(record),
      expires_at: sql<Date>`now() + make_interval(secs => ${STATE_TTL_SECONDS})`,
    })
    .execute();
}

export async function consumePending(db: Database, kvKey: string): Promise<PendingRecord | null> {
  const row = await db.withActor(SYSTEM, (trx) =>
    trx
      .deleteFrom('ephemeral_kv')
      .where('key', '=', kvKey)
      .where('expires_at', '>', sql<Date>`now()`)
      .returning('value')
      .executeTakeFirst(),
  );
  if (row === undefined) return null;
  const parsed = PendingRecordSchema.safeParse(row.value);
  return parsed.success ? parsed.data : null;
}
