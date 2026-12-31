import type { Database } from '@kronaut/db';
import { sql } from 'kysely';

const RECORD_DAYS = 180;
const OPEN_TEXT_DAYS = 7;

const WITHOUT_DESTINATION = sql<boolean>`not exists (
  select from post_destinations d where d.workspace_id = s.workspace_id and d.id = s.destination_id)`;

async function changed(db: Database, workspaceId: string, statement: ReturnType<typeof sql>) {
  const result = await db.withTenant(workspaceId, { kind: 'system' }, (trx) =>
    statement.execute(trx),
  );
  return Number(result.numAffectedRows ?? 0);
}

// The record outlives its post, so the post made again under the same id isn't sent twice unnoticed.
function dropOldRecords(db: Database, workspaceId: string): Promise<number> {
  return changed(
    db,
    workspaceId,
    sql`delete from destination_sends s
         where s.workspace_id = ${workspaceId} and ${WITHOUT_DESTINATION}
           and (s.opened_at is null or s.opened_at < now() - make_interval(days => ${RECORD_DAYS}))`,
  );
}

// An open send keeps what it said for a while, because a check may still need it.
function dropContent(db: Database, workspaceId: string): Promise<number> {
  return changed(
    db,
    workspaceId,
    sql`update destination_sends s
           set rendered_text = null, rendered_sha256 = null, settings = null, media = null, provider_state = '{}'
         where s.workspace_id = ${workspaceId} and ${WITHOUT_DESTINATION}
           and num_nonnulls(s.rendered_text, s.settings, s.media) > 0
           and (s.state <> 'open' or s.opened_at < now() - make_interval(days => ${OPEN_TEXT_DAYS}))`,
  );
}

// A re-send that was prepared counts only while a person's confirmation names it.
function dropStaleResends(db: Database, workspaceId: string): Promise<number> {
  return changed(
    db,
    workspaceId,
    sql`delete from destination_resends r
         where r.workspace_id = ${workspaceId} and not exists (
           select from destination_sends s
             join post_destinations d on d.workspace_id = s.workspace_id and d.id = s.destination_id
            where s.workspace_id = r.workspace_id and s.destination_id = r.destination_id
              and s.position = r.position and s.state = 'open' and s.send_id = r.send_id
              and d.resend_send_id = r.send_id)`,
  );
}

export async function tidySends(db: Database, workspaceId: string) {
  return {
    resends: await dropStaleResends(db, workspaceId),
    sendRecords: await dropOldRecords(db, workspaceId),
    sendContents: await dropContent(db, workspaceId),
  };
}
