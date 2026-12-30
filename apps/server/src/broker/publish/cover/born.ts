import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type CoverKey, setsCoverLater } from '../../../records/video-covers/covers.ts';

// In the transaction that records the video as live, so no live video is without its cover's row. A video that is sent
// once more starts again; the same send recorded twice changes nothing.
export async function coverBorn(
  trx: TenantDb,
  { workspaceId, destinationId, position }: CoverKey & { readonly position: number },
  postType: PostTypeSpec,
): Promise<void> {
  if (position !== 0 || !setsCoverLater(postType)) return;
  await sql`
    insert into destination_covers as c
           (workspace_id, destination_id, send_id, sent_at, state, reason, doubt, settled_at)
    select s.workspace_id, s.destination_id, s.send_id, s.sent_at,
           case when s.before_restore then 'unclear' else 'waiting' end,
           case when s.before_restore then 'restored' end, s.before_restore,
           case when s.before_restore then now() end
      from (select workspace_id, destination_id, send_id, coalesce(opened_at, now()) as sent_at,
                   coalesce(opened_at, now()) <= coalesce((select restored_at from instance_state), '-infinity')
                     as before_restore
              from destination_sends
             where workspace_id = ${workspaceId} and destination_id = ${destinationId} and position = 0
               and state = 'confirmed' and media #> '{0,cover}' is not null) s
    on conflict (workspace_id, destination_id) do update
       set send_id = excluded.send_id, sent_at = excluded.sent_at, state = excluded.state, reason = excluded.reason,
           waits_for = null, doubt = excluded.doubt, tries = 0, next_at = now(), try_id = null, try_at = null,
           ends_as = null, told_at = null, settled_at = excluded.settled_at
     where c.send_id is distinct from excluded.send_id
  `.execute(trx);
}
