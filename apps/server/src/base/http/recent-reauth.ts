import { RECENT_REAUTH_MAX_AGE_MS } from '@kronaut/core';
import { denyError } from './errors.ts';
import type { RequestContext } from './request.ts';

export function requireRecentReauth({ session, now }: RequestContext): void {
  const age =
    session === null
      ? Number.POSITIVE_INFINITY
      : now.epochMilliseconds - session.reauthenticatedAt.epochMilliseconds;
  if (age > RECENT_REAUTH_MAX_AGE_MS) throw denyError('reauth_required');
}
