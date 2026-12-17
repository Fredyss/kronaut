import type { DestinationState, StateReason } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import { APPROVAL_UNBOUND } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import {
  checkClaimAccess,
  checkClaimConsent,
  checkClaimContent,
} from '../../../policy/approval-policy/scheduling-permission/claim.ts';
import { standingParties } from '../../../policy/approval-policy/scheduling-permission/standing.ts';
import { readFrozen } from '../../../records/frozen-content/read.ts';
import type { ResolvedDestination } from '../../../records/frozen-content/snapshot.ts';
import { notifyStanding } from '../../../records/notifications/write.ts';
import { currentLaterItem, failedReason, failLaterItem } from '../chain-step.ts';
import { prepareInput, type Ready } from '../input.ts';
import { schedulerPrincipal } from '../principal.ts';
import { auditTransition, type DestinationUpdate, transition } from '../transition.ts';
import type { ClaimResult, ClaimScope } from './claim.ts';

const ACCOUNT_BLOCKS: Readonly<Record<string, StateReason>> = {
  needs_reauth: 'account_needs_reauth',
  disconnected: 'account_disconnected',
  disabled: 'account_disabled',
};

function selectAccount(trx: TenantDb, workspaceId: string, socialAccountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select([
      'id',
      'status',
      'provider_app_id',
      'provider_account_id',
      'handle',
      'capabilities',
      'brand_id',
      'location_id',
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', socialAccountId)
    .executeTakeFirstOrThrow();
}

export type ClaimAccount = Awaited<ReturnType<typeof selectAccount>>;

export interface Access {
  readonly kind: 'access';
  readonly account: ClaimAccount;
}

export interface Inputs {
  readonly kind: 'inputs';
  readonly entry: ProviderEntry;
  readonly prepared: Ready;
  readonly resolved: ResolvedDestination;
  readonly consent: unknown;
}

async function settle(
  scope: ClaimScope,
  state: DestinationState,
  planned: StateReason | null,
  set: DestinationUpdate = {},
): Promise<ClaimResult> {
  const { trx, job, dest } = scope;
  const later =
    state === 'failed' && dest.main_confirmed ? await currentLaterItem(trx, job) : undefined;
  const reason = failedReason(planned, later);
  await transition(trx, scope.ref, { state, reason, set });
  if (later !== undefined) await failLaterItem(trx, job, later);
  await auditTransition(trx, scope.ref, { state, reason }, null);
  return { kind: 'settled', state };
}

function fail(scope: ClaimScope, code: string, message: string | null = null) {
  return settle(scope, 'failed', 'permanent_error', {
    last_error_code: code,
    last_error_message: message,
  });
}

function claimStanding(scope: ClaimScope) {
  const { job, dest } = scope;
  if (dest.standing_approval_id === null || dest.scheduled_at === null) return null;
  return {
    standingId: dest.standing_approval_id,
    grantId: dest.scheduled_by_grant_id,
    destinationId: job.id,
    scheduledAt: Temporal.Instant.fromEpochMilliseconds(dest.scheduled_at.getTime()),
  };
}

// Once the main item is live a draft would hide it, so the rest of the chain stops as blocked instead.
async function voidStanding(scope: ClaimScope, standingId: string): Promise<ClaimResult> {
  const { trx, job, post, dest } = scope;
  const parties = await standingParties(trx, job.workspaceId, standingId);
  const settled = dest.main_confirmed
    ? await settle(scope, 'blocked', 'policy_denied')
    : await settle(scope, 'draft', 'approval_voided', APPROVAL_UNBOUND);
  await notifyStanding(trx, {
    workspaceId: job.workspaceId,
    kind: 'standing_approval.voided',
    dedupeKey: `standing_voided:${job.id}:${dest.version}`,
    provider: dest.provider,
    socialAccountId: dest.social_account_id,
    postId: post.id,
    destinationId: job.id,
    userIds: [parties.granterId, parties.sponsorId],
  });
  return settled;
}

export async function checkAccess(scope: ClaimScope): Promise<ClaimResult | Access> {
  const { deps, trx, job, post, dest } = scope;
  if (dest.delivery_mode === 'reminder') return settle(scope, 'awaiting_manual', null);
  if (dest.late && !dest.main_confirmed) return settle(scope, 'failed', 'late_window_exceeded');

  const account = await selectAccount(trx, job.workspaceId, dest.social_account_id);
  const accountBlock = ACCOUNT_BLOCKS[account.status];
  if (accountBlock !== undefined) return settle(scope, 'blocked', accountBlock);
  const providerApp = await trx
    .selectFrom('provider_apps')
    .select('status')
    .where('id', '=', account.provider_app_id)
    .executeTakeFirstOrThrow();
  if (providerApp.status !== 'active') return settle(scope, 'blocked', 'app_credentials_invalid');

  const now = deps.now();
  const scheduler = { userId: dest.scheduled_by_user_id, grantId: dest.scheduled_by_grant_id };
  const access = await checkClaimAccess(trx, {
    workspaceId: job.workspaceId,
    postId: post.id,
    bound: await schedulerPrincipal(trx, job.workspaceId, scheduler, now),
    approvalRequestId: dest.approval_request_id,
    standing: claimStanding(scope),
    account: { id: account.id, brandId: account.brand_id, locationId: account.location_id },
    now,
  });
  if (access.kind === 'approval_voided' && dest.standing_approval_id !== null) {
    return voidStanding(scope, dest.standing_approval_id);
  }
  if (access.kind !== 'allowed') return settle(scope, 'blocked', 'policy_denied');
  return { kind: 'access', account };
}

export async function checkContent(
  scope: ClaimScope,
  account: ClaimAccount,
): Promise<ClaimResult | Inputs> {
  const { deps, trx, job, post, dest } = scope;
  const frozen = await readFrozen(trx, {
    workspaceId: job.workspaceId,
    postId: post.id,
    frozenPostVersion: scope.postVersion,
    socialAccountId: dest.social_account_id,
    publishType: dest.publish_type,
  });
  if (frozen === undefined) return fail(scope, 'snapshot_invalid');
  const { resolved, proof } = frozen;

  const claimed = {
    workspaceId: job.workspaceId,
    destinationId: job.id,
    approvalRequestId: dest.approval_request_id,
    proof,
  };
  const content = await checkClaimContent(trx, claimed);
  if (content.kind === 'approval_voided') {
    return settle(scope, 'draft', 'approval_voided', APPROVAL_UNBOUND);
  }

  const entry = deps.providers.get(dest.provider);
  if (entry === undefined) return fail(scope, 'provider_unavailable');
  const consent = await checkClaimConsent(trx, {
    ...claimed,
    schema: entry.manifest.consentSettings,
  });
  if (consent.kind === 'approval_voided') {
    return settle(scope, 'draft', 'approval_voided', APPROVAL_UNBOUND);
  }
  const prepared = await prepareInput(deps, trx, {
    workspaceId: job.workspaceId,
    publishType: dest.publish_type,
    account,
    entry,
    resolved,
    acked: new Set(dest.preflight_acked_codes),
  });
  if (prepared.kind === 'fail') return fail(scope, prepared.code, prepared.message);
  if (prepared.kind === 'no_credential') return settle(scope, 'blocked', 'account_needs_reauth');
  return { kind: 'inputs', entry, prepared, resolved, consent: consent.consent };
}
