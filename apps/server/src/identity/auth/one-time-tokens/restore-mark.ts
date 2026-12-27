import type { TenantDb } from '@kronaut/db';

// A restore brings back the state from before a one-time link was used, so every link also names the restore it was
// issued after.
export async function restoreMark(trx: TenantDb): Promise<string> {
  const state = await trx
    .selectFrom('instance_state')
    .select(['restore_epoch', 'restore_id'])
    .executeTakeFirst();
  return `${state?.restore_epoch ?? 0}:${state?.restore_id ?? ''}`;
}
