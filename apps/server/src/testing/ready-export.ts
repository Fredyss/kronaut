import type { Database } from '@kronaut/db';
import { sql } from 'kysely';

export interface ReadyExport {
  readonly ended: () => Promise<boolean>;
}

export async function addReadyExport(owner: Database, workspaceId: string): Promise<ReadyExport> {
  const { id } = await owner.withActor({ kind: 'system' }, (trx) =>
    trx
      .insertInto('workspace_exports')
      .values({
        workspace_id: workspaceId,
        requested_by_user_id: sql<string>`(select user_id from memberships where workspace_id = ${workspaceId} limit 1)`,
        state: 'ready',
        bytes: 1,
        finished_at: sql<Date>`now()`,
        expires_at: sql<Date>`now() + interval '3 days'`,
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return {
    ended: () =>
      owner.withActor({ kind: 'system' }, async (trx) => {
        const row = await trx
          .selectFrom('workspace_exports')
          .select(sql<boolean>`outdated and expires_at <= now()`.as('ended'))
          .where('id', '=', id)
          .executeTakeFirstOrThrow();
        return row.ended;
      }),
  };
}
