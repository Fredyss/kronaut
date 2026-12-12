import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { hmacToken, randomToken, TOKEN_PREFIX } from '../../base/crypto/crypto.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { normalizeEmail } from '../../identity/auth/email.ts';
import { auditLink } from './audit.ts';
import { LINK_MAX_DAYS } from './store.ts';
import { postsUnits } from './units.ts';

export interface MakeInput {
  readonly workspaceId: string;
  readonly postIds: readonly string[];
  readonly inviteeEmail: string;
  readonly inviteeName: string | undefined;
  readonly canComment: boolean;
  readonly canDecide: boolean;
  readonly language: 'en' | 'sk' | 'cs' | undefined;
  readonly expiresAt: Temporal.Instant;
}

export interface MakeDeps {
  readonly reviewKey: Uint8Array;
  readonly mailEnabled: boolean;
}

async function livePosts(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  const found = await trx
    .selectFrom('posts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', postIds)
    .where('deleted_at', 'is', null)
    .execute();
  if (found.length !== postIds.length) {
    throw unprocessable([{ path: 'body.postIds', code: 'not_found' }]);
  }
}

function checkExpiry(now: Temporal.Instant, expiresAt: Temporal.Instant): void {
  if (expiresAt.epochMilliseconds <= now.epochMilliseconds) {
    throw unprocessable([{ path: 'body.expiresAt', code: 'in_past' }]);
  }
  if (expiresAt.epochMilliseconds > now.add({ hours: 24 * LINK_MAX_DAYS }).epochMilliseconds) {
    throw unprocessable([{ path: 'body.expiresAt', code: 'too_long' }]);
  }
}

async function refuseMember(trx: TenantDb, normalized: string): Promise<void> {
  const { rows } = await sql<{ member: boolean }>`
    select workspace_member_email(${normalized}) as member`.execute(trx);
  if (rows[0]?.member === true) {
    throw unprocessable([{ path: 'body.inviteeEmail', code: 'is_member' }]);
  }
}

async function authorizeLink(
  trx: TenantDb,
  ctx: RequestContext,
  input: MakeInput,
  mailEnabled: boolean,
): Promise<void> {
  const { workspaceId } = input;
  await livePosts(trx, workspaceId, input.postIds);
  const units = await postsUnits(trx, workspaceId, input.postIds);
  ctx.authorize('review_links:create', { workspaceId, units });
  if (!input.canDecide) return;
  // Handing approval to someone outside takes what approving takes: the flag, the reach and a recent sign-in.
  ctx.authorize('approvals:decide', { workspaceId, units }, { isRequester: false });
  if (!mailEnabled) throw unprocessable([{ path: 'body.canDecide', code: 'mail_unavailable' }]);
}

export async function makeLink(
  trx: TenantDb,
  ctx: RequestContext,
  input: MakeInput,
  deps: MakeDeps,
): Promise<{ readonly id: string; readonly token: string }> {
  const userId = ctx.session?.userId;
  if (userId === undefined) throw new HttpError('internal', 'The route needs a session.');
  await authorizeLink(trx, ctx, input, deps.mailEnabled);
  checkExpiry(ctx.now, input.expiresAt);
  const normalized = normalizeEmail(input.inviteeEmail);
  await refuseMember(trx, normalized);
  const token = randomToken(TOKEN_PREFIX.review);
  const { workspaceId } = input;
  const { id } = await trx
    .insertInto('review_links')
    .values({
      workspace_id: workspaceId,
      token_hash: hmacToken(deps.reviewKey, token),
      invitee_email: input.inviteeEmail.trim(),
      invitee_email_normalized: normalized,
      invitee_name: input.inviteeName ?? null,
      can_comment: input.canComment,
      can_decide: input.canDecide,
      language: input.language ?? null,
      expires_at: toDate(input.expiresAt),
      created_by: userId,
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  await trx
    .insertInto('review_link_posts')
    .values(
      input.postIds.map((postId) => ({
        workspace_id: workspaceId,
        review_link_id: id,
        post_id: postId,
      })),
    )
    .execute();
  await auditLink(trx, ctx, {
    workspaceId,
    action: 'review_link.created',
    linkId: id,
    args: {
      posts: input.postIds.length,
      can_comment: input.canComment,
      can_decide: input.canDecide,
      expires_at: input.expiresAt.toString(),
    },
  });
  return { id, token };
}
