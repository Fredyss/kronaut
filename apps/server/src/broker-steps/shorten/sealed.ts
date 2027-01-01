import type { TenantDb } from '@kronaut/db';
import type { SealedShortenerKey } from '../../infrastructure/credentials/shortener-key.ts';
import type { ShortenerProvider } from '../../records/short-links/shortener.ts';
import { SHORTENER_SETTINGS, type ShortenerSettings } from '../../records/short-links/store.ts';

export type StoredShortener = ShortenerSettings & SealedShortenerKey;

export async function loadShortener(
  trx: TenantDb,
  workspaceId: string,
): Promise<StoredShortener | null> {
  const row = await trx
    .selectFrom('link_shorteners')
    .select(SHORTENER_SETTINGS)
    .select(['key_ciphertext', 'key_nonce', 'key_wrapped_dek', 'kek_version', 'aad_v'])
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirst();
  return row === undefined ? null : { ...row, provider: row.provider as ShortenerProvider };
}
