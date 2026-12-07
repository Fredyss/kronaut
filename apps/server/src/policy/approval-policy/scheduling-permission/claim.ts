import { CONTENT_HASH_V, type ContentHashInput, contentHash } from '@kronaut/compose';
import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { Bound } from '../../../base/http/caller/principal.ts';
import type { ConsentSchema } from '../consent/consent-settings.ts';
import { countedConsent } from '../consent/counted.ts';
import { decideSchedule } from './decide.ts';
import { coverProblem } from './standing.ts';
import { approvalStatus } from './status.ts';

export interface ClaimAccessInput {
  readonly workspaceId: string;
  readonly postId: string;
  readonly bound: Bound<Principal> | null;
  readonly approvalRequestId: string | null;
  readonly standing: ClaimStanding | null;
  readonly account: {
    readonly id: string;
    readonly brandId: string | null;
    readonly locationId: string | null;
  };
  readonly now: Temporal.Instant;
}

export interface ClaimStanding {
  readonly standingId: string;
  readonly grantId: string | null;
  readonly destinationId: string;
  readonly scheduledAt: Temporal.Instant;
}

export type ClaimAccess =
  | { readonly kind: 'allowed' }
  | { readonly kind: 'policy_denied' }
  | { readonly kind: 'approval_voided' };

export interface ClaimContentInput {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly approvalRequestId: string | null;
  readonly content: ContentHashInput;
}

export type ClaimContent = { readonly kind: 'allowed' } | { readonly kind: 'approval_voided' };

export interface ClaimConsentInput extends ClaimContentInput {
  readonly schema: ConsentSchema | undefined;
}

export type ClaimConsent =
  | { readonly kind: 'allowed'; readonly consent?: unknown }
  | { readonly kind: 'approval_voided' };

const ALLOWED = { kind: 'allowed' } as const;
const POLICY_DENIED: ClaimAccess = { kind: 'policy_denied' };
const VOIDED = { kind: 'approval_voided' } as const;

async function standingHolds(trx: TenantDb, workspaceId: string, standing: ClaimStanding) {
  if (standing.grantId === null) return false;
  const problem = await coverProblem(trx, {
    workspaceId,
    standingId: standing.standingId,
    grantId: standing.grantId,
    destinationId: standing.destinationId,
    at: standing.scheduledAt,
  });
  return problem === null;
}

export async function checkClaimAccess(
  trx: TenantDb,
  input: ClaimAccessInput,
): Promise<ClaimAccess> {
  const { workspaceId, postId, bound, account, standing } = input;
  if (standing !== null && !(await standingHolds(trx, workspaceId, standing))) return VOIDED;
  const lost = standing === null ? POLICY_DENIED : VOIDED;
  if (bound === null) return lost;
  const approval =
    standing === null
      ? await approvalStatus(trx, workspaceId, postId, input.approvalRequestId)
      : 'approved';
  const unit = {
    ...(account.brandId === null ? {} : { brandId: account.brandId }),
    ...(account.locationId === null ? {} : { locationId: account.locationId }),
    socialAccountId: account.id,
  };
  const actor = { ...bound, now: input.now };
  const decision = decideSchedule(actor, { workspaceId, postId, units: [unit] }, approval);
  return decision.kind === 'allow' ? ALLOWED : lost;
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

export async function checkClaimConsent(
  trx: TenantDb,
  input: ClaimConsentInput,
): Promise<ClaimConsent> {
  if (input.schema === undefined) return ALLOWED;
  const counted = await countedConsent(trx, {
    workspaceId: input.workspaceId,
    destinationId: input.destinationId,
    requestId: input.approvalRequestId,
    contentHash: Buffer.from(await contentHash(input.content)),
    contentHashV: CONTENT_HASH_V,
  });
  if (counted === undefined) return VOIDED;
  const parsed = input.schema.safeParse(counted.settings);
  return parsed.success ? { kind: 'allowed', consent: parsed.data } : VOIDED;
}
