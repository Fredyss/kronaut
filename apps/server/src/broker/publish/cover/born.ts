import type { CoverRef, PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type CoverKey, setsCoverLater } from '../../../records/video-covers/covers.ts';
import { takesCover } from '../../../records/video-covers/limits.ts';

// In the transaction that records the video as live, so no live video is without its cover's row. A video that is sent
// once more starts again; the same send recorded twice changes nothing. A picture that the network doesn't take, by rules
// that are newer than the post, is never sent.
export async function coverBorn(
  trx: TenantDb,
  { workspaceId, destinationId, position }: CoverKey & { readonly position: number },
  postType: PostTypeSpec,
): Promise<void> {
  if (position !== 0 || !setsCoverLater(postType)) return;
  const video = await trx
    .selectFrom('destination_sends')
    .select(sql<CoverRef | null>`media #> '{0,cover}'`.as('cover'))
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where('position', '=', 0)
    .where('state', '=', 'confirmed')
    .executeTakeFirst();
  if (video === undefined || video.cover === null) return;
  const refused = !takesCover(postType, video.cover);
  await sql`
    insert into destination_covers as c
           (workspace_id, destination_id, send_id, sent_at, state, reason, doubt, settled_at)
    select s.workspace_id, s.destination_id, s.send_id, s.sent_at,
           case s.reason when 'restored' then 'unclear' when 'picture_refused' then 'not_set' else 'waiting' end,
           s.reason, s.reason is not distinct from 'restored', case when s.reason is not null then now() end
      from (select workspace_id, destination_id, send_id, coalesce(opened_at, now()) as sent_at,
                   case when coalesce(opened_at, now()) <=
                               coalesce((select restored_at from instance_state), '-infinity') then 'restored'
                        when ${refused}::boolean then 'picture_refused' end as reason
              from destination_sends
             where workspace_id = ${workspaceId} and destination_id = ${destinationId} and position = 0
               and state = 'confirmed') s
    on conflict (workspace_id, destination_id) do update
       set send_id = excluded.send_id, sent_at = excluded.sent_at, state = excluded.state, reason = excluded.reason,
           waits_for = null, doubt = excluded.doubt, tries = 0, next_at = now(), try_id = null, try_at = null,
           ends_as = null, told_at = null, settled_at = excluded.settled_at
     where c.send_id is distinct from excluded.send_id
  `.execute(trx);
}
