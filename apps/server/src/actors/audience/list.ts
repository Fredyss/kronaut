import { contentWarnings } from '@kronaut/compose';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { encodePlace, type Place } from './cursor.ts';
import type { CommentState } from './dto.ts';
import { type AudienceCommentDto, AudienceCommentSchema, type AudiencePage } from './dto.ts';
import { audiencePosts, type Viewer } from './posts.ts';
import { audienceComments, STATE } from './select.ts';

export interface AudienceFilter {
  readonly state?: CommentState | undefined;
  readonly accountId?: string | undefined;
  readonly postId?: string | undefined;
  readonly brand?: { readonly brandId: string | null } | undefined;
}

export interface AudiencePageRequest {
  readonly after: Place | null;
  readonly limit: number;
}

const IS_NEW = sql<boolean>`(${STATE} = 'new')`;
// A page's cursor holds milliseconds.
const WRITTEN = sql<Date>`date_trunc('milliseconds', c.written_at)`;

function filtered(trx: TenantDb, { workspaceId, scope }: Viewer, filter: AudienceFilter) {
  const { state, accountId, postId, brand } = filter;
  let query = audienceComments(trx, workspaceId, scope);
  if (state !== undefined) query = query.where(STATE, '=', state);
  if (accountId !== undefined) query = query.where('c.social_account_id', '=', accountId);
  if (postId !== undefined) query = query.where('d.post_id', '=', postId);
  if (brand?.brandId === null) query = query.where('a.brand_id', 'is', null);
  else if (brand !== undefined) query = query.where('a.brand_id', '=', brand.brandId);
  return query;
}

async function loadPage(
  trx: TenantDb,
  viewer: Viewer,
  filter: AudienceFilter,
  { after, limit }: AudiencePageRequest,
) {
  let query = filtered(trx, viewer, filter);
  if (after !== null) {
    query = query.where(
      sql<boolean>`(${IS_NEW}, ${WRITTEN}, c.id) < (${after.isNew}::boolean, ${after.writtenAt}::timestamptz, ${after.id}::uuid)`,
    );
  }
  return await query
    .select(['c.id', 'c.version', 'c.destination_id', 'c.parent_id', 'c.author_name', 'c.body'])
    .select([WRITTEN.as('written_at'), STATE.as('state')])
    .select(sql<boolean>`c.changed_at is not null`.as('changed'))
    .orderBy(IS_NEW, 'desc')
    .orderBy(WRITTEN, 'desc')
    .orderBy('c.id', 'desc')
    .limit(limit + 1)
    .execute();
}

type Row = Awaited<ReturnType<typeof loadPage>>[number];

// The comments above these, and the channel's own answers under them.
async function loadAround(trx: TenantDb, workspaceId: string, rows: readonly Row[]) {
  const ids = rows.map(({ id }) => id);
  const parents = rows.flatMap(({ parent_id }) => parent_id ?? []);
  return await trx
    .selectFrom('audience_comments')
    .select(['id', 'parent_id', 'own', 'author_name', 'body', 'written_at'])
    .where('workspace_id', '=', workspaceId)
    .where('emptied_at', 'is', null)
    .where((eb) =>
      eb.or([
        eb('id', '=', sql<string>`any(${parents}::uuid[])`),
        eb.and([eb('own', '=', true), eb('parent_id', '=', sql<string>`any(${ids}::uuid[])`)]),
      ]),
    )
    .orderBy('written_at')
    .orderBy('id')
    .execute();
}

type Around = Awaited<ReturnType<typeof loadAround>>[number];

function warningsOf({ body, author_name }: Pick<Around, 'body' | 'author_name'>) {
  const { hiddenCharacters, hiddenText, textDirection } = contentWarnings([
    [body ?? '', author_name ?? ''],
  ]);
  return hiddenCharacters === 0 && !textDirection
    ? null
    : { hiddenCharacters, hiddenText, textDirection };
}

function line(row: Around) {
  return {
    id: encodePublicId('audienceComment', row.id),
    own: row.own,
    authorName: row.author_name,
    text: row.body,
    writtenAt: row.written_at?.toISOString(),
    warnings: warningsOf(row),
  };
}

function commentDto(row: Row, around: readonly Around[]): AudienceCommentDto {
  const above = around.find(({ id }) => id === row.parent_id);
  return AudienceCommentSchema.parse({
    id: encodePublicId('audienceComment', row.id),
    version: row.version,
    state: row.state,
    changed: row.changed,
    destinationId: encodePublicId('destination', row.destination_id),
    authorName: row.author_name,
    text: row.body,
    writtenAt: row.written_at.toISOString(),
    warnings: warningsOf(row),
    under: above === undefined ? null : line(above),
    answers: around.filter(({ own, parent_id }) => own && parent_id === row.id).map(line),
  });
}

export async function listAudience(
  trx: TenantDb,
  viewer: Viewer,
  filter: AudienceFilter,
  page: AudiencePageRequest,
): Promise<AudiencePage> {
  const found = await loadPage(trx, viewer, filter, page);
  const rows = found.slice(0, page.limit);
  const last = found.length > page.limit ? rows.at(-1) : undefined;
  const around = rows.length === 0 ? [] : await loadAround(trx, viewer.workspaceId, rows);
  return {
    items: rows.map((row) => commentDto(row, around)),
    posts: await audiencePosts(
      trx,
      viewer,
      filter.postId === undefined
        ? { destinationIds: [...new Set(rows.map((row) => row.destination_id))] }
        : { postId: filter.postId },
    ),
    nextCursor:
      last === undefined
        ? null
        : encodePlace({ isNew: last.state === 'new', writtenAt: last.written_at, id: last.id }),
  };
}
