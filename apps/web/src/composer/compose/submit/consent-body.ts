import type { TiktokConsent } from '../../../base/providers/tiktok/consent.ts';
import type { Post } from '../../../records/posts/queries.ts';

export function consentBody(
  post: Post,
  given: ReadonlyMap<string, TiktokConsent> | undefined,
  draftOnly = false,
): { consent?: Record<string, TiktokConsent> } {
  if (given === undefined || given.size === 0) return {};
  const consent: Record<string, TiktokConsent> = {};
  for (const [accountId, value] of given) {
    const destination = post.destinations.find(
      (d) => d.accountId === accountId && (!draftOnly || d.state === 'draft'),
    );
    if (destination !== undefined) consent[destination.id] = value;
  }
  return { consent };
}
