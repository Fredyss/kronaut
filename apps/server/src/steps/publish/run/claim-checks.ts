import { type DestinationState, dueTimeOf, type StateReason } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import { isOpen } from '../../../base/workspaces/open.ts';
import type { ContentProof } from '../../../policy/approval-policy/content-proof.ts';
import { APPROVAL_UNBOUND } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import {
  type ClaimCover,
  claimCover,
} from '../../../policy/approval-policy/scheduling-permission/claim.ts';
import { withinRestWindow } from '../../../policy/approval-policy/scheduling-permission/rest-window.ts';
import { readFrozen } from '../../../records/frozen-content/read.ts';
import type { ResolvedDestination } from '../../../records/frozen-content/snapshot.ts';
import { accountBlockOf } from '../account-block.ts';
import { currentLaterItem, failedReason, failLaterItem } from '../chain-step.ts';
import { failRefusedItem, markDoubted } from '../doubted-items.ts';
import { type Checked, checkInput } from '../input.ts';
import { schedulerPrincipal } from '../principal.ts';
import { endDestinationCover } from '../standing-cover.ts';
import { skipOpenItems } from '../stop-waiting.ts';
import { auditTransition, type DestinationUpdate, transition } from '../transition.ts';
import type { ClaimResult, ClaimScope } from './claim.ts';

function selectAccount(trx: TenantDb, workspaceId: string, socialAccountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select(['id', 'status', 'provider_app_id', 'capabilities', 'brand_id', 'location_id'])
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
  readonly checked: Checked;
  readonly resolved: ResolvedDestination;
  readonly consent: unknown;
}

interface Closed {
  readonly kind: 'closed';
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
  else if (state === 'failed' || state === 'blocked') await failRefusedItem(trx, job);
  await auditTransition(trx, scope.ref, { state, reason }, null);
  return { kind: 'settled', state };
}

function fail(scope: ClaimScope, code: string, message: string | null = null) {
  return settle(scope, 'failed', 'permanent_error', {
    last_error_code: code,
    last_error_message: message,
  });
}

function instant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

function claimStanding(scope: ClaimScope) {
  const { dest } = scope;
  if (dest.standing_approval_id === null || dest.scheduled_at === null) return null;
  return {
    standingId: dest.standing_approval_id,
    grantId: dest.scheduled_by_grant_id,
    scheduledAt: instant(dest.scheduled_at),
  };
}

async function voidStanding(scope: ClaimScope, standingId: string): Promise<ClaimResult> {
  const { trx, dest } = scope;
  const destination = {
    ref: scope.ref,
    provider: dest.provider,
    standingId,
  };
  const cause = { kind: 'claim', mainConfirmed: dest.main_confirmed, attemptId: null } as const;
  return { kind: 'settled', state: await endDestinationCover(trx, destination, cause) };
}

function pastRestWindow({ dest, deadlineAt }: ClaimScope): boolean {
  if (dest.approval_request_id === null || dest.published_at === null) return false;
  return !withinRestWindow(dueTimeOf(instant(deadlineAt)), instant(dest.published_at));
}

// The cancel comes first: any other end could be scheduled again, which drops the request.
async function dropCanceled(scope: ClaimScope): Promise<ClaimResult> {
  const result = await settle(scope, 'canceled', 'user_canceled');
  await skipOpenItems(scope.trx, scope.ref);
  return result;
}

export async function checkAccess(scope: ClaimScope): Promise<ClaimResult | Access> {
  const { trx, job, dest } = scope;
  if (dest.cancel_requested_at !== null) return dropCanceled(scope);
  if (dest.delivery_mode === 'reminder') return settle(scope, 'awaiting_manual', null);
  if (dest.late && scope.lateLimit) return settle(scope, 'failed', 'late_window_exceeded');
  if (pastRestWindow(scope)) return settle(scope, 'blocked', 'policy_denied');

  const account = await selectAccount(trx, job.workspaceId, dest.social_account_id);
  const accountBlock = accountBlockOf(account.status);
  if (accountBlock !== null) return settle(scope, 'blocked', accountBlock);
  const providerApp = await trx
    .selectFrom('provider_apps')
    .select('status')
    .where('id', '=', account.provider_app_id)
    .executeTakeFirstOrThrow();
  if (providerApp.status !== 'active') return settle(scope, 'blocked', 'app_credentials_invalid');
  return { kind: 'access', account };
}

interface CoverParts {
  readonly account: ClaimAccount;
  readonly entry: ProviderEntry | undefined;
  readonly prove: (() => Promise<ContentProof>) | null;
}

async function checkCover(scope: ClaimScope, parts: CoverParts): Promise<ClaimCover> {
  const { deps, trx, job, post, dest } = scope;
  const { account } = parts;
  const now = deps.now();
  const scheduler = { userId: dest.scheduled_by_user_id, grantId: dest.scheduled_by_grant_id };
  return await claimCover(trx, {
    workspaceId: job.workspaceId,
    postId: post.id,
    destinationId: job.id,
    bound: await schedulerPrincipal(trx, job.workspaceId, scheduler, now),
    approvalRequestId: dest.approval_request_id,
    standing: claimStanding(scope),
    account: { id: account.id, brandId: account.brand_id, locationId: account.location_id },
    now,
    prove: parts.prove,
    consentSchema: parts.entry?.manifest.consentSettings,
  });
}

type Uncovered = Exclude<ClaimCover, { kind: 'covered' | 'unproven' }>;

async function voidApproval(scope: ClaimScope): Promise<ClaimResult> {
  const { trx, ref, dest } = scope;
  const change = { state: 'draft', reason: 'approval_voided' } as const;
  await transition(trx, ref, { ...change, set: APPROVAL_UNBOUND });
  await markDoubted(trx, ref.workspaceId, [ref.id], 'sending');
  const lost =
    dest.standing_approval_id === null
      ? { requestId: dest.approval_request_id }
      : { standingId: dest.standing_approval_id };
  await auditTransition(trx, ref, { ...change, lost }, null);
  return { kind: 'settled', state: change.state };
}

function settleUncovered(scope: ClaimScope, cover: Uncovered) {
  if (cover.kind === 'standing_voided') return voidStanding(scope, cover.standingId);
  if (cover.kind === 'policy_denied') return settle(scope, 'blocked', 'policy_denied');
  return voidApproval(scope);
}

export async function checkContent(
  scope: ClaimScope,
  account: ClaimAccount,
): Promise<ClaimResult | Inputs | Closed> {
  const { deps, trx, job, post, dest } = scope;
  const frozen = await readFrozen(trx, {
    workspaceId: job.workspaceId,
    postId: post.id,
    frozenPostVersion: scope.postVersion,
    socialAccountId: dest.social_account_id,
    publishType: dest.publish_type,
  });
  const entry = deps.providers.get(dest.provider);
  const cover = await checkCover(scope, { account, entry, prove: frozen?.prove ?? null });
  if (cover.kind !== 'covered' && cover.kind !== 'unproven') {
    // Nobody is bound to a closed workspace, and it may have closed after the claim looked.
    if (!(await isOpen(trx, job.workspaceId))) return { kind: 'closed' };
    return settleUncovered(scope, cover);
  }
  if (frozen === undefined || cover.kind === 'unproven') return fail(scope, 'snapshot_invalid');
  if (entry === undefined) return fail(scope, 'provider_unavailable');
  const { resolved } = frozen;
  const checked = checkInput({
    publishType: dest.publish_type,
    capabilities: account.capabilities,
    entry,
    resolved,
    acked: new Set(dest.preflight_acked_codes),
  });
  if (checked.kind === 'fail') return fail(scope, checked.issue, 'preflight_invalid');
  return { kind: 'inputs', entry, checked, resolved, consent: cover.consent };
}
