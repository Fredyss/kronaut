import { canonicalizeDoc, toPlainText, visibleText } from '@kronaut/compose';
import { type AccessScope, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { visibleIn } from '../../../access/post-access/reads.ts';
import { readResolved } from '../../../records/frozen-content/read.ts';

const POSTS_MAX = 10;
const CANDIDATES_MAX = 30;
const DAYS = 90;
const CHARACTERS_MAX = 1_500;

export interface RecentPostsRequest {
  readonly workspaceId: string;
  readonly brandId: string | null;
  readonly channelIds: readonly string[];
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
}

// An empty brand also means "channels of several brands", so without a brand only a post that can't be one counts.
function ofNoBrand(channelIds: readonly string[]) {
  return sql<boolean>`(d.brand_id_at_freeze IS NULL
    AND d.social_account_id = ANY(${[...channelIds]}::uuid[])
    AND ((SELECT count(*) FROM post_destinations o
           WHERE o.workspace_id = d.workspace_id AND o.post_id = d.post_id) = 1
      OR NOT EXISTS (SELECT 1 FROM brands b WHERE b.workspace_id = d.workspace_id)))`;
}

function newestPerPost(trx: TenantDb, request: RecentPostsRequest) {
  const { workspaceId, brandId, channelIds, scope, now } = request;
  const query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .distinctOn('d.post_id')
    .select([
      'd.post_id',
      'd.social_account_id',
      'd.publish_type',
      'd.frozen_post_version',
      'd.published_at',
    ])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.state', '=', 'published')
    .where('d.published_at', '>', toDate(now.subtract({ hours: DAYS * 24 })))
    .where('p.deleted_at', 'is', null)
    .where(
      brandId === null ? ofNoBrand(channelIds) : sql<boolean>`d.brand_id_at_freeze = ${brandId}`,
    );
  return (scope === null ? query : query.where(visibleIn(scope)))
    .orderBy('d.post_id')
    .orderBy('d.published_at', 'desc')
    .orderBy('d.id');
}

function cut(text: string): string {
  return text.length <= CHARACTERS_MAX ? text : text.slice(0, CHARACTERS_MAX).toWellFormed();
}

export async function recentPosts(trx: TenantDb, request: RecentPostsRequest): Promise<string[]> {
  const rows = await trx
    .selectFrom(newestPerPost(trx, request).as('n'))
    .select(['n.post_id', 'n.social_account_id', 'n.publish_type', 'n.frozen_post_version'])
    .orderBy('n.published_at', 'desc')
    .limit(CANDIDATES_MAX)
    .execute();
  const texts: string[] = [];
  for (const row of rows) {
    if (texts.length === POSTS_MAX) break;
    if (row.frozen_post_version === null) continue;
    const resolved = await readResolved(trx, {
      workspaceId: request.workspaceId,
      postId: row.post_id,
      frozenPostVersion: row.frozen_post_version,
      socialAccountId: row.social_account_id,
      publishType: row.publish_type,
    });
    // The variant holds the text without the signature, which may be another channel's saved text.
    const main = resolved?.variant.items.find(({ role }) => role === 'main');
    if (main === undefined) continue;
    const text = visibleText(toPlainText(canonicalizeDoc(main.doc, main.docSchemaV))).trim();
    if (text !== '') texts.push(cut(text));
  }
  return texts;
}
