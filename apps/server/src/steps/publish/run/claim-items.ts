import type { PostTypeSpec, PublishItem } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { DestinationJob } from '../../../infrastructure/jobs/destination-jobs.ts';
import type { ItemSnapshot } from '../../../records/frozen-content/snapshot.ts';
import { frozenSkips } from '../chain.ts';
import { markDoubted } from '../doubted-items.ts';

export interface ItemPlan {
  readonly items: readonly PublishItem[];
  readonly frozen: readonly ItemSnapshot[];
  readonly postType: PostTypeSpec;
}

async function resetOrAdd(
  trx: TenantDb,
  job: DestinationJob,
  { items, frozen, postType }: ItemPlan,
): Promise<void> {
  const existingItem = await trx
    .selectFrom('destination_items')
    .select('position')
    .where('workspace_id', '=', job.workspaceId)
    .where('destination_id', '=', job.id)
    .executeTakeFirst();
  if (existingItem !== undefined) {
    await trx
      .updateTable('destination_items')
      .set({ state: 'pending' })
      .where('workspace_id', '=', job.workspaceId)
      .where('destination_id', '=', job.id)
      .where('state', 'in', ['sending', 'unconfirmed', 'failed'])
      .execute();
    return;
  }
  const skipped = frozenSkips(postType, items);
  const delays = new Map(frozen.map((item) => [item.position, item.delayMinutes ?? null]));
  await trx
    .insertInto('destination_items')
    .values(
      items.map((item) => ({
        workspace_id: job.workspaceId,
        destination_id: job.id,
        position: item.position,
        role: item.role,
        state: skipped.has(item.position) ? 'skipped' : 'pending',
        delay_minutes: delays.get(item.position) ?? null,
      })),
    )
    .execute();
}

export async function resetItems(
  trx: TenantDb,
  job: DestinationJob,
  plan: ItemPlan,
): Promise<void> {
  await resetOrAdd(trx, job, plan);
  await markDoubted(trx, job.workspaceId, [job.id], 'sending');
}
