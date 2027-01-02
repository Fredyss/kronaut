import type { DB } from '@kronaut/db';
import { type ExpressionBuilder, sql } from 'kysely';
import type { ProviderRegistry } from '../../base/providers/providers.ts';

export const DISCONNECTED_CREDENTIAL_DAYS = 30;
export const GRANT_REVOKED = 'grant_revoked';
export const DATA_DELETION_REQUESTED = 'data_deletion_requested';
export const DATA_DELETED = 'channel.data_deleted';
export const RECONNECTED = 'channel.reconnected';
// The task runs daily; the margin keeps the purge inside the policy deadline despite the run interval plus one missed run or the day it takes to flag a dead grant.
const PURGE_MARGIN_DAYS = 2;

export interface RetentionRule {
  readonly provider: string;
  readonly disconnectedDays: number;
  readonly lapsedDays: number;
}

export type Accounts = ExpressionBuilder<DB & { a: DB['social_accounts'] }, 'a'>;

export function retentionRules(providers: ProviderRegistry): RetentionRule[] {
  return providers
    .list()
    .flatMap(({ manifest }) =>
      manifest.dataRetention === undefined
        ? []
        : [{ provider: manifest.id, ...manifest.dataRetention }],
    );
}

function statusOlderThan(eb: Accounts, status: string, days: number) {
  return eb.and([
    eb('a.status', '=', status),
    eb('a.status_changed_at', '<', sql<Date>`now() - make_interval(days => ${days}::int)`),
  ]);
}

export function credentialsDue(eb: Accounts) {
  return statusOlderThan(eb, 'disconnected', DISCONNECTED_CREDENTIAL_DAYS);
}

export function deletionDue(eb: Accounts) {
  return eb.and([
    eb('a.status', '=', 'disconnected'),
    eb('a.status_reason', '=', DATA_DELETION_REQUESTED),
  ]);
}

export function dataDue(eb: Accounts, rule: RetentionRule) {
  const disconnected = Math.max(rule.disconnectedDays - PURGE_MARGIN_DAYS, 0);
  const lapsed = Math.max(rule.lapsedDays - PURGE_MARGIN_DAYS, 0);
  return eb.and([
    eb('a.provider', '=', rule.provider),
    eb.or([
      statusOlderThan(eb, 'disconnected', disconnected),
      eb.and([
        eb('a.status_reason', '=', GRANT_REVOKED),
        statusOlderThan(eb, 'needs_reauth', disconnected),
      ]),
      statusOlderThan(eb, 'needs_reauth', lapsed),
    ]),
  ]);
}
