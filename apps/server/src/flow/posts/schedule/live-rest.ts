import type { Principal } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import type { LockedDestination } from '../../../access/post-access/locks.ts';
import type { LivePost } from '../../../policy/approval-policy/scheduling-permission/scheduling.ts';

export function liveOf(row: LockedDestination): LivePost | null {
  const { published_at: publishedAt, scheduled_local: local, scheduled_tz: tz } = row;
  if (publishedAt === null || local === null || tz === null) return null;
  return {
    publishedAt: Temporal.Instant.fromEpochMilliseconds(publishedAt.getTime()),
    planned: { local: Temporal.PlainDateTime.from(local.replace(' ', 'T')), tz },
  };
}

// A person who sends the rest later moves only the open parts, not the time the post was planned for (ADR-0104).
export function keepsPlannedTime(principal: Principal, row: LockedDestination): boolean {
  return principal.kind === 'user' && liveOf(row) !== null;
}
