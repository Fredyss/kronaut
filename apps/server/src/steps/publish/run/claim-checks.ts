import type { DestinationState, StateReason } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import type { ContentProof } from '../../../policy/approval-policy/content-proof.ts';
import { APPROVAL_UNBOUND } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import {
  type ClaimCover,
  claimCover,
} from '../../../policy/approval-policy/scheduling-permission/claim.ts';
import { readFrozen } from '../../../records/frozen-content/read.ts';
import type { ResolvedDestination } from '../../../records/frozen-content/snapshot.ts';
import { currentLaterItem, failedReason, failLaterItem, failUnsentItem } from '../chain-step.ts';
import { prepareInput, type Ready } from '../input.ts';
import { schedulerPrincipal } from '../principal.ts';
import { endDestinationCover } from '../standing-cover.ts';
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

// Any other wait, or an earlier send that ended otherwise, leaves the item in flight, so sending it again needs a person's acknowledgement.
async function failRefusedItem({ trx, job, dest }: ClaimScope): Promise<void> {
  if (dest.state_reason !== 'rate_limited') return;
  const doubted = await trx
    .selectFrom('publish_attempts as a')
    .innerJoin('destination_items as i', (join) =>
      join
        .onRef('i.workspace_id', '=', 'a.workspace_id')
        .onRef('i.destination_id', '=', 'a.destination_id')
        .onRef('i.position', '=', 'a.item_position'),
    )
    .select('a.id')
    .where('a.workspace_id', '=', job.workspaceId)
    .where('a.destination_id', '=', job.id)
    .where('a.public_send_at', 'is not', null)
    .where('a.outcome', 'is distinct from', 'rate_limited')
    .where('i.state', '=', 'sending')
    .executeTakeFirst();
  if (doubted === undefined) await failUnsentItem(trx, job);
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
  else if (state === 'failed' || state === 'blocked') await failRefusedItem(scope);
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
  const { dest } = scope;
  if (dest.standing_approval_id === null || dest.scheduled_at === null) return null;
  return {
    standingId: dest.standing_approval_id,
    grantId: dest.scheduled_by_grant_id,
    scheduledAt: Temporal.Instant.fromEpochMilliseconds(dest.scheduled_at.getTime()),
  };
}

async function voidStanding(scope: ClaimScope, standingId: string): Promise<ClaimResult> {
  const { trx, dest } = scope;
  const destination = { ref: scope.ref, provider: dest.provider, standingId };
  const cause = { kind: 'claim', mainConfirmed: dest.main_confirmed } as const;
  const state = await endDestinationCover(trx, destination, cause);
  if (state === 'blocked') await failRefusedItem(scope);
  return { kind: 'settled', state };
}

export async function checkAccess(scope: ClaimScope): Promise<ClaimResult | Access> {
  const { trx, job, dest } = scope;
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

function settleUncovered(scope: ClaimScope, cover: Uncovered) {
  if (cover.kind === 'standing_voided') return voidStanding(scope, cover.standingId);
  if (cover.kind === 'policy_denied') return settle(scope, 'blocked', 'policy_denied');
  return settle(scope, 'draft', 'approval_voided', APPROVAL_UNBOUND);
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
  const entry = deps.providers.get(dest.provider);
  const cover = await checkCover(scope, { account, entry, prove: frozen?.prove ?? null });
  if (cover.kind !== 'covered' && cover.kind !== 'unproven') return settleUncovered(scope, cover);
  if (frozen === undefined || cover.kind === 'unproven') return fail(scope, 'snapshot_invalid');
  if (entry === undefined) return fail(scope, 'provider_unavailable');
  const { resolved } = frozen;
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
  return { kind: 'inputs', entry, prepared, resolved, consent: cover.consent };
}
