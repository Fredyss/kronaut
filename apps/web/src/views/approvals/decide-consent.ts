import type { TiktokConsent } from '../../base/providers/tiktok/consent.ts';
import { type ConsentEntry, useConsents } from '../../base/providers/tiktok/use-consents.ts';
import { providerUi } from '../../base/providers/ui.ts';
import type { Channel } from '../../records/channels/queries.ts';
import type { Post } from '../../records/posts/queries.ts';
import type { DecisionConsent } from './actions.ts';
import type { ApprovalRequest } from './queries.ts';

interface ConsentTarget {
  readonly destinationId: string;
  readonly id: string;
  readonly label: string;
}

export interface DecideConsent {
  readonly entries: readonly ConsentEntry[];
  readonly value: DecisionConsent | null;
}

export interface ConsentSource {
  readonly request: ApprovalRequest;
  readonly post: Post;
  readonly channels: readonly Channel[];
}

function consentTargets({ request, post, channels }: ConsentSource): ConsentTarget[] {
  return request.destinations.flatMap(({ destinationId }) => {
    const destination = post.destinations.find((d) => d.id === destinationId);
    if (destination === undefined || providerUi(destination.provider).consent !== true) return [];
    const channel = channels.find((c) => c.id === destination.accountId);
    const label = channel?.displayName ?? providerUi(destination.provider).name();
    return [{ destinationId, id: destination.accountId, label }];
  });
}

export function useDecideConsent(workspaceId: string, source: ConsentSource): DecideConsent {
  const targets = consentTargets(source);
  const { entries, given } = useConsents(workspaceId, targets);
  if (given === null) return { entries, value: null };
  const value: Record<string, TiktokConsent> = {};
  for (const { destinationId, id } of targets) {
    const consent = given.get(id);
    if (consent !== undefined) value[destinationId] = consent;
  }
  return { entries, value };
}
