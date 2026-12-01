import { type ContentHashInput, contentHash } from '@kronaut/compose';
import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { Bound } from '../../../base/http/caller/principal.ts';
import { decideSchedule } from './decide.ts';
import { approvalStatus } from './status.ts';

export interface ClaimAccessInput {
  readonly workspaceId: string;
  readonly postId: string;
  readonly bound: Bound<Principal> | null;
  readonly approvalRequestId: string | null;
  readonly account: {
    readonly id: string;
    readonly brandId: string | null;
    readonly locationId: string | null;
  };
  readonly now: Temporal.Instant;
}

export type ClaimAccess = { readonly kind: 'allowed' } | { readonly kind: 'policy_denied' };

export interface ClaimContentInput {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly approvalRequestId: string | null;
  readonly content: ContentHashInput;
}

export type ClaimContent = { readonly kind: 'allowed' } | { readonly kind: 'approval_voided' };

const ALLOWED = { kind: 'allowed' } as const;
const POLICY_DENIED: ClaimAccess = { kind: 'policy_denied' };
const VOIDED: ClaimContent = { kind: 'approval_voided' };

export async function checkClaimAccess(
  trx: TenantDb,
  input: ClaimAccessInput,
): Promise<ClaimAccess> {
  const { workspaceId, postId, bound, account } = input;
  if (bound === null) return POLICY_DENIED;
  const approval = await approvalStatus(trx, workspaceId, postId, input.approvalRequestId);
  const unit = {
    ...(account.brandId === null ? {} : { brandId: account.brandId }),
    ...(account.locationId === null ? {} : { locationId: account.locationId }),
    socialAccountId: account.id,
  };
  const actor = { ...bound, now: input.now };
  const decision = decideSchedule(actor, { workspaceId, postId, units: [unit] }, approval);
  return decision.kind === 'allow' ? ALLOWED : POLICY_DENIED;
}

export async function checkClaimContent(
  trx: TenantDb,
  input: ClaimContentInput,
): Promise<ClaimContent> {
  if (input.approvalRequestId === null) return ALLOWED;
  const bound = await trx
    .selectFrom('approval_request_destinations')
    .select('content_hash')
    .where('workspace_id', '=', input.workspaceId)
    .where('request_id', '=', input.approvalRequestId)
    .where('destination_id', '=', input.destinationId)
    .executeTakeFirst();
  const hash = Buffer.from(await contentHash(input.content));
  return bound === undefined || !hash.equals(bound.content_hash) ? VOIDED : ALLOWED;
}
