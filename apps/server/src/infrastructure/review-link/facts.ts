import type { ReviewerPrincipal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { linkUsable } from './usable.ts';

export async function linkFacts(trx: TenantDb, reviewer: ReviewerPrincipal, lock = true) {
  const query = trx
    .selectFrom('review_links as l')
    .innerJoin('workspaces as w', 'w.id', 'l.workspace_id')
    .select([
      'l.invitee_email',
      'l.invitee_email_normalized',
      'l.invitee_name',
      'l.language',
      'l.can_comment',
      'l.can_decide',
      'l.created_by',
      'l.expires_at',
      'l.otp_failures',
      'w.name as workspace',
    ])
    .select(sql<boolean>`coalesce(l.otp_locked_until > now(), false)`.as('locked'))
    .select(linkUsable('l').as('live'))
    .where('l.workspace_id', '=', reviewer.workspaceId)
    .where('l.id', '=', reviewer.reviewerId);
  return await (lock ? query.modifyEnd(sql`for update of l`) : query).executeTakeFirstOrThrow();
}

export type LinkFacts = Awaited<ReturnType<typeof linkFacts>>;
