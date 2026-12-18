import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';

export type LinkStatus = 'active' | 'expired' | 'revoked';

export function linkUsable(alias: string) {
  return sql<boolean>`${sql.ref(`${alias}.revoked_at`)} IS NULL AND ${sql.ref(`${alias}.expires_at`)} > now()`;
}

export function linkStatus(
  row: { readonly revoked_at: Date | null; readonly expires_at: Date },
  now: Temporal.Instant,
): LinkStatus {
  if (row.revoked_at !== null) return 'revoked';
  return row.expires_at.getTime() <= now.epochMilliseconds ? 'expired' : 'active';
}
