import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type AuditActor, auditActor } from '../../../access/audit/write.ts';
import {
  destinationRef,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
  partsWait,
} from '../../../access/post-access/locks.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { endCoversOf, lockPostsOfCovers } from '../../../records/video-covers/covers.ts';
import { type CoverCause, endDestinationCover } from '../../../steps/publish/standing-cover.ts';
import { discardPublishProgress } from '../draft/progress.ts';

export type CoverScope =
  | { readonly kind: 'standing'; readonly standingId: string }
  | { readonly kind: 'grant'; readonly grantId: string };

export interface CoverEnder {
  readonly actor: AuditActor;
  readonly requestId: string;
}

export interface CoverEnd {
  readonly by: CoverEnder;
  readonly workspaceId: string;
  readonly postId: string;
  readonly rows: readonly LockedDestination[];
}

export async function requestEnder(
  trx: TenantDb,
  workspaceId: string,
  ctx: RequestContext,
): Promise<CoverEnder> {
  return { actor: await auditActor(trx, workspaceId, ctx), requestId: ctx.requestId };
}

// A live post's open parts stop with the cover (ADR-0104). A destination that retries its main post
// keeps its binding until the claim, which checks the cover again and voids it there. One a restore holds
// stays for the claim too, which blocks it: a draft would hide that it may be live (ADR-0020).
async function coveredPosts(trx: TenantDb, workspaceId: string, ids: ReadonlySet<string>) {
  if (ids.size === 0) return [];
  const rows = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .distinct()
    .where('workspace_id', '=', workspaceId)
    .where((eb) =>
      eb.or([
        eb('state', '=', 'scheduled'),
        eb.and([eb('state', '=', 'retry_wait'), eb('published_at', 'is not', null)]),
      ]),
    )
    .where('standing_approval_id', 'in', [...ids])
    .orderBy('post_id')
    .execute();
  return rows.map((row) => row.post_id);
}

export async function endCoverLocked(trx: TenantDb, end: CoverEnd): Promise<void> {
  const { by, workspaceId, postId, rows } = end;
  if (rows.length === 0) return;
  const cause: CoverCause = {
    kind: 'ended',
    ctx: { requestId: by.requestId },
    actor: by.actor,
    correlationId: randomUUID(),
  };
  const voided: string[] = [];
  for (const row of rows) {
    const standingId = row.standing_approval_id;
    if (standingId === null) continue;
    const ref = destinationRef(workspaceId, postId, row, row.frozen_post_version);
    const state = await endDestinationCover(
      trx,
      { ref, provider: row.provider, standingId },
      cause,
    );
    if (state === 'draft') voided.push(row.id);
  }
  await discardPublishProgress(trx, workspaceId, voided);
  await recordPostSettlement(trx, workspaceId, postId);
}

async function scopedIds(trx: TenantDb, workspaceId: string, scope: CoverScope) {
  const query = trx
    .selectFrom('standing_approvals')
    .select('id')
    .where('workspace_id', '=', workspaceId);
  const found = await (scope.kind === 'standing'
    ? query.where('id', '=', scope.standingId)
    : query.where('grant_id', '=', scope.grantId)
  ).execute();
  return new Set(found.map((row) => row.id));
}

// Videos that are out, whose picture may still wait for its turn (ADR-0129).
async function liveUnder(
  trx: TenantDb,
  workspaceId: string,
  ids: ReadonlySet<string>,
  scope: CoverScope,
): Promise<{ readonly id: string; readonly post_id: string }[]> {
  return await trx
    .selectFrom('post_destinations as d')
    .innerJoin('destination_covers as c', (join) =>
      join.onRef('c.workspace_id', '=', 'd.workspace_id').onRef('c.destination_id', '=', 'd.id'),
    )
    .select(['d.id', 'd.post_id'])
    .where('d.workspace_id', '=', workspaceId)
    .where('c.state', '=', 'waiting')
    .where((eb) =>
      eb.or([
        ...(ids.size === 0 ? [] : [eb('d.standing_approval_id', 'in', [...ids])]),
        ...(scope.kind === 'grant' ? [eb('d.scheduled_by_grant_id', '=', scope.grantId)] : []),
      ]),
    )
    .execute();
}

export async function endCover(
  trx: TenantDb,
  by: CoverEnder,
  workspaceId: string,
  scope: CoverScope,
): Promise<void> {
  // Ends of cover take posts in different orders across passes, so they run one at a time per workspace.
  await sql`select pg_advisory_xact_lock(hashtextextended(${`standing_end:${workspaceId}`}, 0))`.execute(
    trx,
  );
  const ids = await scopedIds(trx, workspaceId, scope);
  const live = await liveUnder(trx, workspaceId, ids, scope);
  const covered = await coveredPosts(trx, workspaceId, ids);
  await lockPostsOfCovers(trx, workspaceId, [...covered, ...live.map((row) => row.post_id)]);
  for (const postId of covered) {
    await lockCurrent(trx, workspaceId, postId);
    const rows = await lockDestinations(trx, workspaceId, postId);
    const ended = rows.filter(
      (row) =>
        (row.state === 'scheduled' || partsWait(row)) &&
        !row.restore_doubt &&
        row.standing_approval_id !== null &&
        ids.has(row.standing_approval_id),
    );
    await endCoverLocked(trx, { by, workspaceId, postId, rows: ended });
  }
  await endCoversOf(
    trx,
    workspaceId,
    'right_ended',
    live.map((row) => row.id),
  );
}
