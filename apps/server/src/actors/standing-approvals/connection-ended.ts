import type { Database, TenantDb } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import * as z from 'zod';
import { type CoverEnder, endCover } from '../../flow/posts/schedule/standing-end.ts';
import { notifyStanding } from '../../records/notifications/write.ts';

const SYSTEM = { kind: 'system' } as const;
const REQUEST_ID = 'connection-ended';

const PayloadSchema = z.object({
  workspaceId: z.uuid(),
  grantId: z.uuid(),
  endedBy: z.uuid().nullable(),
});

type Ended = z.output<typeof PayloadSchema>;

export interface ConnectionEndedDeps {
  readonly db: Database;
  readonly logger: Logger;
}

function enderOf(endedBy: string | null): CoverEnder {
  const actor =
    endedBy === null
      ? ({ actor_kind: 'system', actor_id: null, surface: 'worker' } as const)
      : ({ actor_kind: 'user', actor_id: endedBy, surface: 'ui' } as const);
  return { actor, requestId: REQUEST_ID };
}

// Nobody asked for this end, so the people behind each live standing approval hear of it even with nothing scheduled.
async function notifyEnded(trx: TenantDb, { workspaceId, grantId }: Ended): Promise<void> {
  const rows = await trx
    .selectFrom('standing_approvals as s')
    .innerJoin('access_grants as g', (join) =>
      join.onRef('g.workspace_id', '=', 's.workspace_id').onRef('g.id', '=', 's.grant_id'),
    )
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 's.workspace_id').onRef('a.id', '=', 's.social_account_id'),
    )
    .select([
      's.id',
      's.social_account_id',
      's.granted_by_user_id',
      'g.sponsor_user_id',
      'a.provider',
    ])
    .where('s.workspace_id', '=', workspaceId)
    .where('s.grant_id', '=', grantId)
    .where('s.revoked_at', 'is', null)
    .where(sql<boolean>`s.window_end > g.revoked_at`)
    .execute();
  for (const row of rows) {
    await notifyStanding(trx, {
      workspaceId,
      kind: 'standing_approval.agent_ended',
      dedupeKey: `standing_agent_ended:${row.id}`,
      provider: row.provider,
      socialAccountId: row.social_account_id,
      postId: null,
      destinationId: null,
      userIds: [row.granted_by_user_id, row.sponsor_user_id],
    });
  }
}

// Neither step may hold up the other: a notice that keeps failing must not leave the posts scheduled.
export async function settleEndedConnection(db: Database, ended: Ended): Promise<void> {
  const { workspaceId, grantId, endedBy } = ended;
  try {
    if (endedBy === null) {
      await db.withTenant(workspaceId, SYSTEM, (trx) => notifyEnded(trx, ended));
    }
  } finally {
    await db.withTenant(workspaceId, SYSTEM, (trx) =>
      endCover(trx, enderOf(endedBy), workspaceId, { kind: 'grant', grantId }),
    );
  }
}

export function connectionEndedTask({ db, logger }: ConnectionEndedDeps): Task {
  return async (payload, { job }) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      logger.error('connection ended job payload is invalid');
      return;
    }
    try {
      await settleEndedConnection(db, parsed.data);
    } catch (error) {
      const { grantId } = parsed.data;
      const last = job.attempts >= job.max_attempts;
      logger[last ? 'error' : 'warn']({ grantId, last }, 'an ended connection kept its cover');
      throw error;
    }
  };
}
