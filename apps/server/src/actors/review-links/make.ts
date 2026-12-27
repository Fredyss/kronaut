import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { writeResourceAudit } from '../../access/audit/write.ts';
import { hmacToken, randomToken, TOKEN_PREFIX } from '../../base/crypto/crypto.ts';
import { requireOpenSession } from '../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { normalizeEmail } from '../../identity/auth/email.ts';
import type { Addressed } from './reviewer/mail.ts';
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

export interface Made {
  readonly id: string;
  readonly token: string;
  readonly invite: Addressed | null;
}

async function livePosts(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  // FOR SHARE waits for an edit that holds the post, and the next statement's snapshot then sees its destinations.
  await trx
    .selectFrom('posts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', postIds)
    .forShare()
    .execute();
  const found = await trx
    .selectFrom('posts')
    .select('id')
    .select((eb) =>
      eb
        .exists(
          eb
            .selectFrom('post_destinations as d')
            .select(sql`1`.as('one'))
            .whereRef('d.workspace_id', '=', 'posts.workspace_id')
            .whereRef('d.post_id', '=', 'posts.id'),
        )
        .as('has_destination'),
    )
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', postIds)
    .where('deleted_at', 'is', null)
    .execute();
  if (found.length !== postIds.length) {
    throw unprocessable([{ path: 'body.postIds', code: 'not_found' }]);
  }
  // A reviewer's comments and decisions are notified under the post's channel, so a post with none has nobody to tell.
  if (found.some((post) => !post.has_destination)) {
    throw unprocessable([{ path: 'body.postIds', code: 'no_destinations' }]);
  }
}

// The table's CHECK measures from the transaction's now(), so the route measures from it too.
async function checkExpiry(trx: TenantDb, expiresAt: Temporal.Instant): Promise<void> {
  const { rows } = await sql<{ past: boolean; long: boolean }>`
    select ${toDate(expiresAt)}::timestamptz <= now() as past,
           ${toDate(expiresAt)}::timestamptz > now() + make_interval(days => ${LINK_MAX_DAYS}) as long`.execute(
    trx,
  );
  if (rows[0]?.past !== false) throw unprocessable([{ path: 'body.expiresAt', code: 'in_past' }]);
  if (rows[0]?.long !== false) throw unprocessable([{ path: 'body.expiresAt', code: 'too_long' }]);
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
): Promise<Made> {
  const userId = ctx.session?.userId;
  if (userId === undefined) throw new HttpError('internal', 'The route needs a session.');
  await requireOpenSession(trx, ctx.session);
  await authorizeLink(trx, ctx, input, deps.mailEnabled);
  await checkExpiry(trx, input.expiresAt);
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
  await writeResourceAudit(trx, ctx, {
    workspaceId,
    action: 'review_link.created',
    resourceKind: 'review_link',
    resourceId: id,
    args: {
      posts: input.postIds.length,
      can_comment: input.canComment,
      can_decide: input.canDecide,
      expires_at: input.expiresAt.toString(),
    },
  });
  const invite = deps.mailEnabled ? await inviteAddress(trx, input) : null;
  return { id, token, invite };
}

async function inviteAddress(trx: TenantDb, input: MakeInput): Promise<Addressed> {
  const { name } = await trx
    .selectFrom('workspaces')
    .select('name')
    .where('id', '=', input.workspaceId)
    .executeTakeFirstOrThrow();
  return { to: input.inviteeEmail.trim(), language: input.language ?? null, workspace: name };
}
