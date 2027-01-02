import type { TenantDb } from '@kronaut/db';
import type { ShortenerProvider } from './shortener.ts';

export interface ShortenerSettings {
  readonly id: string;
  readonly provider: ShortenerProvider;
  readonly base_url: string;
  readonly domain: string | null;
  readonly created_at: Date;
  readonly updated_at: Date;
}

export const SHORTENER_SETTINGS = [
  'id',
  'provider',
  'base_url',
  'domain',
  'created_at',
  'updated_at',
] as const;

export async function shortenerSettings(
  trx: TenantDb,
  workspaceId: string,
): Promise<ShortenerSettings | null> {
  const row = await trx
    .selectFrom('link_shorteners')
    .select(SHORTENER_SETTINGS)
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirst();
  return row === undefined ? null : { ...row, provider: row.provider as ShortenerProvider };
}

export function shortenerDto(row: ShortenerSettings) {
  return {
    provider: row.provider,
    baseUrl: row.base_url,
    domain: row.domain,
    hasKey: true,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
