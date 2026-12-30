import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { CoverKey } from './covers.ts';

// Kronaut sent the video and never found it, so it can't set the cover that a person approved with it.
export async function coverOfUnfoundVideo(trx: TenantDb, key: CoverKey): Promise<void> {
  await sql`
    insert into destination_covers (workspace_id, destination_id, send_id, sent_at, state, reason, settled_at)
    select workspace_id, destination_id, send_id, opened_at, 'not_set', 'video_unknown', now()
      from destination_sends
     where workspace_id = ${key.workspaceId} and destination_id = ${key.destinationId} and position = 0
       and state = 'open' and media #> '{0,cover}' is not null
    on conflict (workspace_id, destination_id) do nothing
  `.execute(trx);
}
