import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

// An AI label on a video or a photo also reaches the pictures made of it, which triggers change one by one. Whoever
// sets one on a stored medium holds them all first, or a draft that holds some of them and a delete that waits for it
// could close a circle with the label (Lock order, chapter 05).
export async function holdPicturesOf(
  trx: TenantDb,
  workspaceId: string,
  mediaId: string,
): Promise<void> {
  await sql`
    with recursive pictures (id) as (
      select ${mediaId}::uuid
      union
      select made.id from pictures join (
        select video_id as source, image_id as id from media_stills where workspace_id = ${workspaceId}
        union all
        select photo_id, media_asset_id from brand_images where workspace_id = ${workspaceId}
      ) made on made.source = pictures.id)
    select m.id from media_assets m
     where m.workspace_id = ${workspaceId} and m.id in (select id from pictures)
     order by m.id for key share of m`.execute(trx);
}
