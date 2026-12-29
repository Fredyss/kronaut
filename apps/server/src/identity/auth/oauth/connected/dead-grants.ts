import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { CRON_TASKS } from '../../../../infrastructure/jobs/cron-tasks.ts';
import { repeatConnectionEnded } from '../../../../infrastructure/jobs/jobs.ts';
import { sweepCron } from '../../../../infrastructure/jobs/workspace-sweep.ts';
import { type GrantEvent, revokeOAuthGrant } from '../grant-audit.ts';
import { SYSTEM } from '../tokens.ts';
import { LIVE_FAMILY } from './connected.ts';

const WALK = { task: CRON_TASKS.oauthGrantSweep, closed: 'visit' } as const;
const REQUEST_ID = 'oauth-grant-sweep';

async function revokeDeadIn(trx: TenantDb, workspaceId: string): Promise<number> {
  const dead = await trx
    .selectFrom('access_grants as g')
    .select('g.id')
    .where('g.workspace_id', '=', workspaceId)
    .where('g.kind', '=', 'oauth')
    .where('g.revoked_at', 'is', null)
    .where(sql<boolean>`not ${LIVE_FAMILY}`)
    .forUpdate()
    .execute();
  let revoked = 0;
  for (const grant of dead) {
    const event: GrantEvent = {
      workspaceId,
      grantId: grant.id,
      actor: { kind: 'system' },
      requestId: REQUEST_ID,
      surface: 'worker',
    };
    if (await revokeOAuthGrant(trx, event, 'family_expired')) revoked++;
  }
  return revoked;
}

// The job that takes the cover gives up after its retries, or a post was scheduled while the connection ended.
async function repeatLeftovers(trx: TenantDb, workspaceId: string): Promise<number> {
  const left = await trx
    .selectFrom('access_grants as g')
    .innerJoin('standing_approvals as s', (join) =>
      join.onRef('s.workspace_id', '=', 'g.workspace_id').onRef('s.grant_id', '=', 'g.id'),
    )
    .innerJoin('post_destinations as d', (join) =>
      join
        .onRef('d.workspace_id', '=', 's.workspace_id')
        .onRef('d.standing_approval_id', '=', 's.id'),
    )
    .select(['g.id', 'g.revoked_by'])
    .distinct()
    .where('g.workspace_id', '=', workspaceId)
    .where('g.kind', '=', 'oauth')
    .where('g.revoked_at', 'is not', null)
    .where((eb) =>
      eb.or([
        eb('d.state', '=', 'scheduled'),
        eb.and([eb('d.state', '=', 'retry_wait'), eb('d.published_at', 'is not', null)]),
      ]),
    )
    .execute();
  for (const grant of left) {
    await repeatConnectionEnded(trx, {
      workspaceId,
      grantId: grant.id,
      endedBy: grant.revoked_by,
    });
  }
  return left.length;
}

// A dead family can't come back to life, so revoking it changes what Connected agents shows, not who gets in.
export async function revokeDeadGrants(deps: {
  readonly db: Database;
  readonly logger: Logger;
}): Promise<string> {
  const counts = { workspaces: 0, revoked: 0, repeated: 0, failed: 0 };
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    // Ending never waits for the repeat: a failure there must not keep an expired connection (ADR-0101).
    try {
      counts.repeated += await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
        repeatLeftovers(trx, workspaceId),
      );
    } finally {
      counts.revoked += await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
        revokeDeadIn(trx, workspaceId),
      );
    }
  });
}
