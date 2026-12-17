import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { channelPolicy } from '../../policy/approval-policy/policy.ts';
import { DAILY_CAP_DEFAULT, WINDOW_MAX_DAYS } from './store.ts';

export interface GrantInput {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly accountId: string;
  readonly windowStart: Temporal.Instant | undefined;
  readonly windowEnd: Temporal.Instant;
  readonly dailyCap: number | undefined;
}

async function liveKey(trx: TenantDb, workspaceId: string, grantId: string) {
  const key = await trx
    .selectFrom('access_grants')
    .select(['sponsor_user_id', 'scopes'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', grantId)
    .where('kind', '=', 'api_key')
    .where('revoked_at', 'is', null)
    .where((eb) => eb.or([eb('expires_at', 'is', null), eb('expires_at', '>', sql<Date>`now()`)]))
    .executeTakeFirst();
  if (key === undefined) {
    throw unprocessable([{ path: 'body.grantId', code: 'not_found' }]);
  }
  if (!key.scopes.includes('posts:schedule')) {
    throw unprocessable([{ path: 'body.grantId', code: 'cannot_schedule' }]);
  }
  return key;
}

function windowStart(now: Temporal.Instant, start: Temporal.Instant | undefined) {
  return start === undefined || Temporal.Instant.compare(start, now) < 0 ? now : start;
}

function checkWindow(now: Temporal.Instant, start: Temporal.Instant, end: Temporal.Instant): void {
  const latest = now.add({ hours: 24 * WINDOW_MAX_DAYS });
  if (Temporal.Instant.compare(end, start) <= 0) {
    throw unprocessable([{ path: 'body.windowEnd', code: 'before_start' }]);
  }
  if (Temporal.Instant.compare(end, latest) > 0) {
    throw unprocessable([{ path: 'body.windowEnd', code: 'too_long' }]);
  }
}

async function refuseLive(trx: TenantDb, input: GrantInput): Promise<void> {
  const live = await trx
    .selectFrom('standing_approvals')
    .select('id')
    .where('workspace_id', '=', input.workspaceId)
    .where('grant_id', '=', input.grantId)
    .where('social_account_id', '=', input.accountId)
    .where('revoked_at', 'is', null)
    .executeTakeFirst();
  if (live !== undefined) {
    throw new HttpError(
      'conflict',
      'This key already has a standing approval on this channel. Revoke it before granting a new one.',
    );
  }
}

export async function grantStanding(
  trx: TenantDb,
  ctx: RequestContext,
  input: GrantInput,
  providers: ProviderRegistry,
): Promise<string> {
  const { workspaceId, grantId, accountId } = input;
  const account = await requireChannel(trx, { workspaceId, accountId });
  const key = await liveKey(trx, workspaceId, grantId);
  const policy = await channelPolicy(trx, workspaceId, account.brand_id);
  const unit = {
    ...(account.brand_id === null ? {} : { brandId: account.brand_id }),
    ...(account.location_id === null ? {} : { locationId: account.location_id }),
    socialAccountId: account.id,
  };
  const userId = ctx.session?.userId ?? null;
  ctx.authorize(
    'approvals:decide',
    { workspaceId, units: [unit] },
    { isRequester: key.sponsor_user_id === userId, allowSelfApproval: policy.allowSelfApproval },
  );
  if (userId === null) throw new HttpError('internal', 'The route needs a session.');
  if (policy.mode === 'required' && policy.requiredApprovals > 1) {
    throw unprocessable([{ path: 'body.channelId', code: 'policy_needs_more_approvals' }]);
  }
  // A standing approval carries no person's consent, which belongs to one content hash (ADR-0087).
  if (providers.get(account.provider)?.manifest.consentSettings !== undefined) {
    throw unprocessable([{ path: 'body.channelId', code: 'cannot_schedule' }]);
  }
  const start = windowStart(ctx.now, input.windowStart);
  checkWindow(ctx.now, start, input.windowEnd);
  await refuseLive(trx, input);
  const dailyCap = input.dailyCap ?? DAILY_CAP_DEFAULT;
  const { id, window_start: storedStart } = await trx
    .insertInto('standing_approvals')
    .values({
      workspace_id: workspaceId,
      grant_id: grantId,
      social_account_id: accountId,
      granted_by_user_id: userId,
      window_start: sql<Date>`greatest(${toDate(start)}::timestamptz, now())`,
      window_end: toDate(input.windowEnd),
      daily_cap: dailyCap,
    })
    .returning(['id', 'window_start'])
    .executeTakeFirstOrThrow();
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'standing_approval.granted',
    resourceKind: 'standing_approval',
    resourceId: id,
    accountIds: [accountId],
    args: {
      grant_id: grantId,
      window_start: Temporal.Instant.fromEpochMilliseconds(storedStart.getTime()).toString(),
      window_end: input.windowEnd.toString(),
      daily_cap: dailyCap,
    },
  });
  return id;
}
