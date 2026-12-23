import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { LIVE_FAMILY } from '../../identity/auth/oauth/connected/connected.ts';

const AGENT_KINDS = ['api_key', 'oauth'] as const;

export const OnboardingSchema = z.object({
  channel: z.boolean(),
  apiKey: z.boolean(),
  agentDraft: z.boolean(),
  agentApproved: z.boolean(),
  agentPublished: z.boolean(),
});

export type OnboardingProgress = z.output<typeof OnboardingSchema>;

async function exists(query: { executeTakeFirst(): Promise<unknown> }): Promise<boolean> {
  return (await query.executeTakeFirst()) !== undefined;
}

function agentPosts(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('posts as p')
    .innerJoin('access_grants as g', (join) =>
      join
        .onRef('g.workspace_id', '=', 'p.workspace_id')
        .onRef('g.id', '=', 'p.created_by_grant_id'),
    )
    .where('p.workspace_id', '=', workspaceId)
    .where('g.kind', 'in', AGENT_KINDS);
}

function liveCredential(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('access_grants as g')
    .select(sql`1`.as('one'))
    .where('g.workspace_id', '=', workspaceId)
    .where('g.revoked_at', 'is', null)
    .where((eb) =>
      eb.or([
        eb.and([
          eb('g.kind', '=', 'api_key'),
          eb.or([eb('g.expires_at', 'is', null), eb('g.expires_at', '>', sql<Date>`now()`)]),
        ]),
        eb.and([eb('g.kind', '=', 'oauth'), LIVE_FAMILY]),
      ]),
    )
    .limit(1);
}

export async function readProgress(
  trx: TenantDb,
  workspaceId: string,
): Promise<OnboardingProgress> {
  const channel = await exists(
    trx
      .selectFrom('social_accounts')
      .select(sql`1`.as('one'))
      .where('workspace_id', '=', workspaceId)
      .where('status', '<>', 'disconnected')
      .limit(1),
  );
  const apiKey = await exists(liveCredential(trx, workspaceId));
  const agentDraft = await exists(agentPosts(trx, workspaceId).select(sql`1`.as('one')).limit(1));
  const agentApproved = await exists(
    agentPosts(trx, workspaceId)
      .select(sql`1`.as('one'))
      .where((eb) =>
        eb.or([
          eb.exists(
            eb
              .selectFrom('approval_requests as r')
              .select(sql`1`.as('one'))
              .whereRef('r.workspace_id', '=', 'p.workspace_id')
              .whereRef('r.post_id', '=', 'p.id')
              .where('r.state', 'in', ['approved', 'revoked']),
          ),
          eb.exists(
            eb
              .selectFrom('audit_events as e')
              .select(sql`1`.as('one'))
              .whereRef('e.workspace_id', '=', 'p.workspace_id')
              .whereRef('e.post_id', '=', 'p.id')
              .where('e.action', 'in', ['destination.scheduled', 'destination.rescheduled'])
              .where(sql<boolean>`e.args_summary ->> 'approval_source' = 'standing'`),
          ),
        ]),
      )
      .limit(1),
  );
  const agentPublished = await exists(
    agentPosts(trx, workspaceId)
      .innerJoin('post_destinations as d', (join) =>
        join.onRef('d.workspace_id', '=', 'p.workspace_id').onRef('d.post_id', '=', 'p.id'),
      )
      .select(sql`1`.as('one'))
      .where('d.state', '=', 'published')
      .limit(1),
  );
  return { channel, apiKey, agentDraft, agentApproved, agentPublished };
}
