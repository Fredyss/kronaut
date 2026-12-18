import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { Bound } from '../../../base/http/caller/principal.ts';
import type { ConsentSchema } from '../consent/consent-settings.ts';
import { countedConsent } from '../consent/counted.ts';
import type { ContentProof } from '../content-proof.ts';
import { decideSchedule } from './decide.ts';
import { coverProblem } from './standing.ts';
import { approvalStatus } from './status.ts';

export interface ClaimCoverInput {
  readonly workspaceId: string;
  readonly postId: string;
  readonly destinationId: string;
  readonly bound: Bound<Principal> | null;
  readonly approvalRequestId: string | null;
  readonly standing: ClaimStanding | null;
  readonly account: {
    readonly id: string;
    readonly brandId: string | null;
    readonly locationId: string | null;
  };
  readonly now: Temporal.Instant;
  readonly prove: (() => Promise<ContentProof>) | null;
  readonly consentSchema: ConsentSchema | undefined;
}

export interface ClaimStanding {
  readonly standingId: string;
  readonly grantId: string | null;
  readonly scheduledAt: Temporal.Instant;
}

export type ClaimCover =
  | { readonly kind: 'covered'; readonly consent?: unknown }
  | { readonly kind: 'policy_denied' }
  | { readonly kind: 'standing_voided'; readonly standingId: string }
  | { readonly kind: 'approval_voided' }
  | { readonly kind: 'unproven' };

type Access = { readonly kind: 'allowed' } | { readonly kind: 'policy_denied' | 'approval_voided' };

const ALLOWED = { kind: 'allowed' } as const;
const COVERED = { kind: 'covered' } as const;
const POLICY_DENIED = { kind: 'policy_denied' } as const;
const VOIDED = { kind: 'approval_voided' } as const;
const UNPROVEN = { kind: 'unproven' } as const;

async function standingHolds(trx: TenantDb, input: ClaimCoverInput, standing: ClaimStanding) {
  if (standing.grantId === null) return false;
  const problem = await coverProblem(trx, {
    workspaceId: input.workspaceId,
    standingId: standing.standingId,
    grantId: standing.grantId,
    destinationId: input.destinationId,
    at: standing.scheduledAt,
  });
  return problem === null;
}

async function checkAccess(trx: TenantDb, input: ClaimCoverInput): Promise<Access> {
  const { workspaceId, postId, bound, account, standing } = input;
  if (standing !== null && !(await standingHolds(trx, input, standing))) return VOIDED;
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

async function contentHolds(
  trx: TenantDb,
  input: ClaimCoverInput,
  prove: () => Promise<ContentProof>,
): Promise<boolean> {
  if (input.approvalRequestId === null) return true;
  const bound = await trx
    .selectFrom('approval_request_destinations')
    .select('content_hash')
    .where('workspace_id', '=', input.workspaceId)
    .where('request_id', '=', input.approvalRequestId)
    .where('destination_id', '=', input.destinationId)
    .executeTakeFirst();
  if (bound === undefined) return false;
  const { hash } = await prove();
  return hash.equals(bound.content_hash);
}

async function countedSettings(
  trx: TenantDb,
  input: ClaimCoverInput,
  proof: ContentProof,
  schema: ConsentSchema,
) {
  const counted = await countedConsent(trx, {
    workspaceId: input.workspaceId,
    destinationId: input.destinationId,
    requestId: input.approvalRequestId,
    proof,
  });
  if (counted === undefined) return undefined;
  const parsed = schema.safeParse(counted.settings);
  return parsed.success ? { consent: parsed.data } : undefined;
}

export async function claimCover(trx: TenantDb, input: ClaimCoverInput): Promise<ClaimCover> {
  const access = await checkAccess(trx, input);
  if (access.kind === 'approval_voided' && input.standing !== null) {
    return { kind: 'standing_voided', standingId: input.standing.standingId };
  }
  if (access.kind !== 'allowed') return POLICY_DENIED;
  const { prove, consentSchema: schema } = input;
  const needsProof = input.approvalRequestId !== null || schema !== undefined;
  if (prove === null) return needsProof ? UNPROVEN : COVERED;
  if (!(await contentHolds(trx, input, prove))) return VOIDED;
  if (schema === undefined) return COVERED;
  const settings = await countedSettings(trx, input, await prove(), schema);
  return settings === undefined ? VOIDED : { kind: 'covered', consent: settings.consent };
}
