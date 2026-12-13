import { APPROVAL_REAUTH_MAX_AGE_MS, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { RequestContext } from '../../../base/http/request.ts';
import { actingReviewer, currentSession, linkFacts } from './session.ts';

export const ReviewSessionSchema = z.object({
  inviteeName: z.string().nullable(),
  canComment: z.boolean(),
  canDecide: z.boolean(),
  language: z.enum(['en', 'sk', 'cs']).nullable(),
  expiresAt: z.iso.datetime(),
  locked: z.boolean(),
  verifiedUntil: z.iso.datetime().nullable(),
  postIds: z.array(z.string()),
});

export async function readReviewSession(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
): Promise<z.input<typeof ReviewSessionSchema>> {
  const reviewer = actingReviewer(ctx);
  const link = await linkFacts(trx, reviewer, false);
  const session = await currentSession(trx, ctx, key, false);
  const verified = reviewer.otpVerified ? session.verified_at : null;
  return {
    inviteeName: link.invitee_name,
    canComment: link.can_comment,
    canDecide: link.can_decide,
    language: ReviewSessionSchema.shape.language.parse(link.language),
    expiresAt: link.expires_at.toISOString(),
    locked: link.locked,
    verifiedUntil:
      verified === null
        ? null
        : new Date(verified.getTime() + APPROVAL_REAUTH_MAX_AGE_MS).toISOString(),
    postIds: reviewer.postIds.map((id) => encodePublicId('post', id)),
  };
}
