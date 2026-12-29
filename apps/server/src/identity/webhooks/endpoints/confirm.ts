import { sql } from 'kysely';
import { auditEndpoint, type EndpointActor } from './save.ts';
import { type EndpointRef, lockEndpoint } from './store.ts';

// Lifts the restore pause, and what waited goes out. Nothing was sent meanwhile, so the failures counted before don't
// count against it.
export async function confirmEndpoint(actor: EndpointActor, ref: EndpointRef): Promise<void> {
  await actor.ctx.tenant(async (trx) => {
    const row = await lockEndpoint(trx, ref);
    if (row.paused_at === null) return;
    await trx
      .updateTable('webhook_endpoints')
      .set({
        paused_at: null,
        consecutive_failures: 0,
        failing_since: null,
        updated_at: sql<Date>`now()`,
      })
      .where('workspace_id', '=', ref.workspaceId)
      .where('id', '=', ref.endpointId)
      .execute();
    await auditEndpoint(trx, actor, {
      action: 'webhook_endpoint.confirmed',
      endpointId: ref.endpointId,
    });
  });
}
