import { type Schedule, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { clonePost } from '../../flow/posts/draft/clone.ts';
import { actAs, ownerActing } from '../../flow/posts/owner/owner.ts';
import { type OwnerEnv, type OwnerTurn, openTurn, takeTurn } from '../../flow/posts/owner/turn.ts';
import type { PoolRow } from './pool.ts';

export interface SlotFill {
  readonly env: OwnerEnv;
  readonly accountId: string;
  readonly slot: Schedule;
  readonly pool: PoolRow;
}

async function copyOf(trx: TenantDb, fill: SlotFill): Promise<OwnerTurn> {
  const { env, pool, slot } = fill;
  const { workspaceId, now } = env;
  const acting = await ownerActing(trx, workspaceId, pool, now);
  await actAs(trx, acting.actor);
  const copyId = await clonePost(
    trx,
    { providers: env.providers, acting },
    {
      workspaceId,
      sourceId: pool.post_id,
      origin: 'duplicate',
      owner: pool,
      at: { local: slot.local, timezone: slot.tz },
      seriesId: null,
      accountId: fill.accountId,
    },
  );
  return await openTurn(trx, env, acting, copyId);
}

export async function fillSlot(trx: TenantDb, fill: SlotFill) {
  const turn = await copyOf(trx, fill);
  const at = { scheduleLocal: fill.slot.local.toString(), scheduleTz: fill.slot.tz };
  const outcome = await takeTurn(trx, turn, at, 'repeat');
  await trx
    .insertInto('evergreen_runs')
    .values({
      workspace_id: fill.env.workspaceId,
      evergreen_post_id: fill.pool.post_id,
      social_account_id: fill.accountId,
      copy_post_id: turn.locked.id,
      slot_at: toDate(fill.slot.at),
    })
    .execute();
  return outcome;
}
