import type { Principal } from '@kronaut/core';
import type { DB } from '@kronaut/db';
import type { ExpressionBuilder } from 'kysely';

export interface RequesterRow {
  readonly requested_by_user_id: string | null;
  readonly requested_by_grant_id: string | null;
  readonly requested_by_sponsor_user_id: string | null;
}

export function requesterSponsor(eb: ExpressionBuilder<DB, 'approval_requests'>) {
  return eb
    .selectFrom('access_grants as g')
    .select('g.sponsor_user_id')
    .whereRef('g.workspace_id', '=', 'approval_requests.workspace_id')
    .whereRef('g.id', '=', 'approval_requests.requested_by_grant_id')
    .as('requested_by_sponsor_user_id');
}

// A key acts for its sponsor, so its sponsor approving the key's request is self-approval.
export function requestingUser(row: RequesterRow): string | null {
  return row.requested_by_user_id ?? row.requested_by_sponsor_user_id;
}

export function openedRequest(principal: Principal | null, row: RequesterRow): boolean {
  if (principal?.kind === 'user') return row.requested_by_user_id === principal.userId;
  if (principal?.kind === 'grant') return row.requested_by_grant_id === principal.grantId;
  return false;
}

export function isOwnRequest(principal: Principal | null, row: RequesterRow): boolean {
  if (principal?.kind === 'user') return requestingUser(row) === principal.userId;
  return openedRequest(principal, row);
}
