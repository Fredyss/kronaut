import { storedDoc } from '@kronaut/compose';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { type AuditSource, writeResourceAudit } from '../../access/audit/write.ts';
import { excerptOf, loadMains } from '../../access/post-access/reads.ts';
import { HttpError } from '../../base/http/errors.ts';
import { iso } from '../../base/http/time.ts';
import { lockOpen } from '../../base/workspaces/open.ts';
import { lockErasing } from '../../flow/posts/draft/erase-deleted.ts';
import type { RecordEntry } from '../../infrastructure/deletion-log/log.ts';
import { outdateExports } from '../../infrastructure/exports/outdate.ts';
import { isErasedAddress } from '../../infrastructure/review-link/erased.ts';
import { endLink } from './revoke.ts';

const POSTS_SHOWN = 50;
// An audit row holds 4096 bytes, and an id takes 39 of them.
const IDS_PER_AUDIT_ROW = 80;

export const ReviewerErasureSchema = z.object({
  reviewLinkIds: z.array(z.string()),
  scheduledPosts: z.number().int().nonnegative(),
  posts: z.array(
    z.object({ id: z.string(), excerpt: z.string(), scheduledAt: z.iso.datetime().nullable() }),
  ),
});

type ReviewerErasure = z.output<typeof ReviewerErasureSchema>;

interface Erasing {
  readonly by: AuditSource;
  readonly userId: string;
  readonly record: RecordEntry;
}

export interface ErasableLink {
  readonly workspaceId: string;
  readonly id: string;
}

const NOTHING: ReviewerErasure = { reviewLinkIds: [], scheduledPosts: 0, posts: [] };

async function addressOf(trx: TenantDb, { workspaceId, id }: ErasableLink): Promise<string | null> {
  const link = await trx
    .selectFrom('review_links')
    .select('invitee_email_normalized as address')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirst();
  if (link === undefined) throw new HttpError('not_found', 'Not found.');
  return link.address === null || isErasedAddress(link.address) ? null : link.address;
}

function linksTo(trx: TenantDb, workspaceId: string, address: string) {
  return trx
    .selectFrom('review_links')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('invitee_email_normalized', '=', address)
    .orderBy('id');
}

// Posts that still go out on an approval this reviewer gave: erasing them takes nothing back from a finished approval.
async function restingPosts(trx: TenantDb, workspaceId: string, address: string) {
  return await trx
    .selectFrom('post_destinations as d')
    .select(['d.post_id', sql<Date | null>`min(d.scheduled_at)`.as('scheduled_at')])
    .select(sql<number>`(count(*) over ())::int`.as('total'))
    .where('d.workspace_id', '=', workspaceId)
    .where('d.state', 'in', ['scheduled', 'retry_wait'])
    .where(({ exists, selectFrom }) =>
      exists(
        selectFrom('approval_decisions as a')
          .select(sql`1`.as('one'))
          .whereRef('a.workspace_id', '=', 'd.workspace_id')
          .whereRef('a.request_id', '=', 'd.approval_request_id')
          .where('a.decision', '=', 'approve')
          .where('a.reviewer_email_normalized', '=', address),
      ),
    )
    .groupBy('d.post_id')
    .orderBy('scheduled_at')
    .orderBy('d.post_id')
    .limit(POSTS_SHOWN)
    .execute();
}

export async function previewReviewerErasure(
  trx: TenantDb,
  link: ErasableLink,
): Promise<ReviewerErasure> {
  const { workspaceId } = link;
  const address = await addressOf(trx, link);
  if (address === null) return NOTHING;
  const links = await linksTo(trx, workspaceId, address).execute();
  const rows = await restingPosts(trx, workspaceId, address);
  const ids = rows.map((row) => row.post_id);
  const mains = ids.length === 0 ? [] : await loadMains(trx, workspaceId, ids);
  const docs = new Map(mains.map((main) => [main.post_id, main.doc]));
  return {
    reviewLinkIds: links.map(({ id }) => encodePublicId('reviewLink', id)),
    scheduledPosts: rows[0]?.total ?? 0,
    posts: rows.map((row) => {
      const doc = docs.get(row.post_id);
      return {
        id: encodePublicId('post', row.post_id),
        excerpt: doc === undefined ? '' : excerptOf(storedDoc(doc)),
        scheduledAt: iso(row.scheduled_at),
      };
    }),
  };
}

async function eraseInDatabase(trx: TenantDb, address: string): Promise<string[]> {
  try {
    const { rows } = await sql<{ ids: string[] }>`
      select erase_reviewer(${address})::text[] as ids`.execute(trx);
    return rows[0]?.ids ?? [];
  } catch (err) {
    if ((err as { code?: unknown }).code !== 'KR001') throw err;
    throw new HttpError('conflict', 'A new review link to this reviewer was just made. Try again.');
  }
}

async function auditErasure(
  trx: TenantDb,
  by: AuditSource,
  link: ErasableLink,
  ids: readonly string[],
): Promise<void> {
  for (let start = 0; start < ids.length; start += IDS_PER_AUDIT_ROW) {
    await writeResourceAudit(trx, by, {
      workspaceId: link.workspaceId,
      action: 'reviewer.erased',
      resourceKind: 'review_link',
      resourceId: link.id,
      args: { review_links: ids.slice(start, start + IDS_PER_AUDIT_ROW) },
    });
  }
}

// Runs in the caller's own transaction, which holds their session and membership. The links are locked in id order before
// anything changes, so a vote under way is either erased too or refused.
export async function eraseReviewer(
  trx: TenantDb,
  link: ErasableLink,
  { by, userId, record }: Erasing,
): Promise<void> {
  const { workspaceId } = link;
  if (!(await lockOpen(trx, workspaceId))) throw new HttpError('not_found', 'Not found.');
  await lockErasing(trx, workspaceId);
  const address = await addressOf(trx, link);
  if (address === null) return;
  const links = await linksTo(trx, workspaceId, address).forUpdate().execute();
  for (const { id } of links) await endLink(trx, by, { workspaceId, id }, userId);
  const reviewLinkIds = await eraseInDatabase(trx, address);
  if (reviewLinkIds.length === 0) return;
  await outdateExports(trx, workspaceId);
  await auditErasure(trx, by, link, reviewLinkIds);
  await record({ kind: 'reviewer.erased', workspaceId, reviewLinkIds });
}
