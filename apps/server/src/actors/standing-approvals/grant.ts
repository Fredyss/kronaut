import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { requireOpenSession } from '../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { channelPolicy } from '../../policy/approval-policy/policy.ts';
import { DAILY_CAP_DEFAULT, WINDOW_MAX_DAYS } from './store.ts';

export interface GrantInput {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly accountIds: readonly string[];
  readonly windowStart: Temporal.Instant | undefined;
  readonly windowEnd: Temporal.Instant;
  readonly dailyCap: number | undefined;
}

async function liveAgent(trx: TenantDb, workspaceId: string, grantId: string) {
  const agent = await trx
    .selectFrom('access_grants')
    .select(['kind', 'sponsor_user_id', 'scopes', 'oauth_redirect_origin'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', grantId)
    .where(sql<boolean>`standing_agent_live(workspace_id, id)`)
    .executeTakeFirst();
  if (agent === undefined) {
    throw unprocessable([{ path: 'body.grantId', code: 'not_found' }]);
  }
  if (!agent.scopes.includes('posts:schedule')) {
    throw unprocessable([{ path: 'body.grantId', code: 'cannot_schedule' }]);
  }
  // Without it nobody can show the granter where the app sent its sign-in (ADR-0101).
  if (agent.kind === 'oauth' && agent.oauth_redirect_origin === null) {
    throw unprocessable([{ path: 'body.grantId', code: 'reconnect_first' }]);
  }
  return agent;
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

interface ChannelGrant {
  readonly input: GrantInput;
  readonly accountId: string;
  readonly path: string;
  readonly sponsorId: string;
  readonly start: Temporal.Instant;
  readonly providers: ProviderRegistry;
}

async function refuseLive(trx: TenantDb, { input, accountId, path }: ChannelGrant): Promise<void> {
  const live = await trx
    .selectFrom('standing_approvals')
    .select('id')
    .where('workspace_id', '=', input.workspaceId)
    .where('grant_id', '=', input.grantId)
    .where('social_account_id', '=', accountId)
    .where('revoked_at', 'is', null)
    .executeTakeFirst();
  if (live !== undefined) {
    throw alreadyGranted(path);
  }
}

const CHANNEL_DENIALS: ReadonlySet<string> = new Set(['out_of_scope', 'self_approval']);

// The person picked several channels at once, so a refusal that is about one of them names it.
function namingChannel(error: unknown, path: string): unknown {
  if (!(error instanceof HttpError)) return error;
  if (error.code === 'not_found') return unprocessable([{ path, code: 'not_found' }]);
  const code = error.details?.[0]?.code;
  if (error.code !== 'forbidden' || code === undefined || !CHANNEL_DENIALS.has(code)) return error;
  return new HttpError(error.code, error.message, { details: [{ path, code }] });
}

function alreadyGranted(path: string): HttpError {
  return new HttpError(
    'conflict',
    'This agent already has a standing approval on this channel. Revoke it before granting a new one.',
    { details: [{ path, code: 'already_granted' }] },
  );
}

function isLiveDuplicate(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { code, constraint } = error as { code?: unknown; constraint?: unknown };
  return code === '23505' && constraint === 'ux_standing_live';
}

export interface CoverRequest {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly path: string;
  readonly sponsorId: string;
  readonly providers: ProviderRegistry;
}

export async function mayCover(
  trx: TenantDb,
  ctx: RequestContext,
  { workspaceId, accountId, path, sponsorId, providers }: CoverRequest,
): Promise<string> {
  const account = await requireChannel(trx, { workspaceId, accountId });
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
    { isRequester: sponsorId === userId, allowSelfApproval: policy.allowSelfApproval },
  );
  if (userId === null) throw new HttpError('internal', 'The route needs a session.');
  if (policy.mode === 'required' && policy.requiredApprovals > 1) {
    throw unprocessable([{ path, code: 'policy_needs_more_approvals' }]);
  }
  // A standing approval carries no person's consent, which belongs to one content hash (ADR-0087).
  if (providers.get(account.provider)?.manifest.consentSettings !== undefined) {
    throw unprocessable([{ path, code: 'cannot_schedule' }]);
  }
  return userId;
}

async function grantChannel(
  trx: TenantDb,
  ctx: RequestContext,
  grant: ChannelGrant,
): Promise<string> {
  const { input, accountId, start } = grant;
  const { workspaceId, grantId } = input;
  const userId = await mayCover(trx, ctx, { ...grant, workspaceId });
  await refuseLive(trx, grant);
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

// All or none: every channel is checked in one transaction, in one lock order, and one refusal grants nothing.
export async function grantStanding(
  trx: TenantDb,
  ctx: RequestContext,
  input: GrantInput,
  providers: ProviderRegistry,
): Promise<string[]> {
  await requireOpenSession(trx, ctx.session);
  const agent = await liveAgent(trx, input.workspaceId, input.grantId);
  const start = windowStart(ctx.now, input.windowStart);
  checkWindow(ctx.now, start, input.windowEnd);
  const channels = input.accountIds
    .map((accountId, index) => ({ accountId, path: `body.channelIds.${index}` }))
    .sort((a, b) => (a.accountId < b.accountId ? -1 : 1));
  const granted = new Map<string, string>();
  for (const { accountId, path } of channels) {
    const sponsorId = agent.sponsor_user_id;
    const channel = { input, accountId, path, sponsorId, start, providers };
    try {
      granted.set(accountId, await grantChannel(trx, ctx, channel));
    } catch (error) {
      throw isLiveDuplicate(error) ? alreadyGranted(path) : namingChannel(error, path);
    }
  }
  return input.accountIds.map((accountId) => granted.get(accountId) ?? '');
}
