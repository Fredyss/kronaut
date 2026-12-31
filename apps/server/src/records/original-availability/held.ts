import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';
import { clearsOn, WAITS_END } from './clearing-settings.ts';
import { ORIGINAL_STORED } from './original.ts';
import { POSTER_TRANSFORM } from './thumbnail.ts';
import { postsUsing } from './use.ts';

// Why a video isn't cleared, the first that fits.
export const HELD_REASONS = [
  'kept',
  'damaged',
  'in_use',
  'repeats',
  'no_published_post',
  'thumbnail_damaged',
] as const;

export type HeldReason = (typeof HELD_REASONS)[number];

export interface StoredVideo {
  readonly id: string;
  readonly name: string | null;
  readonly key: string;
  readonly bytes: number;
  // Null when nothing needs the original any more: the video is free, and its wait can begin.
  readonly held: HeldReason | null;
  readonly waits: boolean;
  // Something went out after the wait had begun, for example a post that was deleted while it was being published.
  readonly late: boolean;
  // The earliest time it is cleared, or null while clearing is off or the video doesn't wait.
  readonly clears_on: Date | null;
  // That time has come. Whether publishing is paused, the workspace closed or an export under way is for the caller to
  // ask.
  readonly due: boolean;
  // The posts it went out in.
  readonly posts: readonly string[];
}

export interface VideosAsked {
  readonly workspaceId: string;
  // Undefined for all videos of the workspace.
  readonly only?: {
    readonly ids: readonly string[];
    // The posts to look at for whether they went out, as the last answer named them, because reading all is slow. Another
    // one that has the video since then emptied its clock, so it isn't due.
    readonly posts: readonly string[];
  };
}

function idList(ids: readonly string[]) {
  return sql`${[...ids]}::uuid[]`;
}

// What went out, by the frozen revision of each destination: the main part once the destination was published, a later
// part once it was confirmed. Variants of one post can have different media. A deleted post counts.
function wentOut({ workspaceId, only }: VideosAsked) {
  const posts = only === undefined ? sql`true` : sql`d.post_id = any(${idList(only.posts)})`;
  return sql`
    select (m->>'assetId')::uuid as id, max(d.published_at) as last_at,
           array_agg(distinct d.post_id) as posts
      from post_destinations d
      join post_revisions r on r.workspace_id = d.workspace_id and r.post_id = d.post_id
       and r.post_version = d.frozen_post_version
     cross join jsonb_array_elements(r.snapshot->'destinations') e
     cross join jsonb_array_elements(r.snapshot->'variants') v
     cross join jsonb_array_elements(v->'items') i
     cross join jsonb_array_elements(i->'media') m
     where d.workspace_id = ${workspaceId} and d.published_at is not null and ${posts}
       and e->>'socialAccountId' = d.social_account_id::text and e->>'publishType' = d.publish_type
       and v->>'id' = e->>'variantId' and m->>'kind' = 'video'
       and (i->>'role' = 'main' or exists (
         select 1 from destination_items x
          where x.workspace_id = d.workspace_id and x.destination_id = d.id
            and x.position = (i->>'position')::int and x.state = 'confirmed'))
     group by 1`;
}

// A post is settled once each of its channels is published or canceled. One without a channel is still a draft.
function unsettled(workspaceId: RawBuilder<unknown>, postId: RawBuilder<unknown>) {
  return sql`(
    not exists (select 1 from post_destinations
                 where workspace_id = ${workspaceId} and post_id = ${postId})
    or exists (select 1 from post_destinations
                where workspace_id = ${workspaceId} and post_id = ${postId}
                  and state not in ('published', 'canceled')))`;
}

function repeats(workspaceId: RawBuilder<unknown>, postId: RawBuilder<unknown>) {
  return sql`(
    exists (select 1 from evergreen_posts
             where workspace_id = ${workspaceId} and post_id = ${postId} and state = 'active')
    or exists (select 1 from posts p
                 join post_series s on s.workspace_id = p.workspace_id and s.id = p.series_id
                where p.workspace_id = ${workspaceId} and p.id = ${postId}
                  and s.state in ('active', 'paused')))`;
}

// The videos of a workspace with a file and why it is still needed, in the order of their ids.
export async function storedVideos(trx: TenantDb, asked: VideosAsked): Promise<StoredVideo[]> {
  const { workspaceId, only } = asked;
  const using = postsUsing(sql`a.workspace_id`, sql`a.id`);
  const usedBy = (what: typeof repeats) =>
    sql`exists (select 1 from (${using}) u where ${what(sql`a.workspace_id`, sql`u.post_id`)})`;
  const free = sql`case when free_since is not null then greatest(free_since, last_at) end`;
  const { rows } = await sql<Omit<StoredVideo, 'bytes'> & { readonly bytes: string }>`
    with went_out as materialized (${wentOut(asked)}),
    videos as materialized (
      select a.id, a.original_name as name, a.storage_key as key, a.bytes, a.free_since, o.last_at,
             coalesce(o.posts, '{}') as posts,
             case when a.kept_at is not null then 'kept'
                  when a.damaged_at is not null then 'damaged'
                  when ${usedBy(unsettled)} then 'in_use'
                  when ${usedBy(repeats)} then 'repeats'
                  when o.id is null then 'no_published_post'
                  when not exists (
                    select 1 from media_renditions t
                     where t.workspace_id = a.workspace_id and t.media_asset_id = a.id
                       and t.transform_hash = ${POSTER_TRANSFORM} and t.damaged_at is null)
                  then 'thumbnail_damaged' end as held
        from media_assets a left join went_out o on o.id = a.id
       where a.workspace_id = ${workspaceId} and a.kind = 'video' and a.deleted_at is null
         and ${ORIGINAL_STORED}
         and ${only === undefined ? sql`true` : sql`a.id = any(${idList(only.ids)})`})
    select w.*, coalesce(clears_on <= ${WAITS_END}, false) as due
      from (select id, name, key, bytes, posts, held, free_since is not null as waits,
                   coalesce(free_since < last_at, false) as late,
                   case when held is null then ${clearsOn(free)} end as clears_on
              from videos) w
     order by id`.execute(trx);
  return rows.map((row) => ({ ...row, bytes: Number(row.bytes) }));
}
