import type { TiktokConsent } from '../../../base/providers/tiktok/consent.ts';
import { type ConsentEntry, useConsents } from '../../../base/providers/tiktok/use-consents.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { Plan } from '../submit/plan.ts';
import type { Mode } from '../when/when.ts';

type ConsentMode = 'none' | 'panels' | 'approver' | 'bound';

export interface ComposeConsent {
  readonly mode: ConsentMode;
  readonly entries: readonly ConsentEntry[];
  readonly given: ReadonlyMap<string, TiktokConsent> | null;
  readonly ready: boolean;
}

interface ConsentScope {
  readonly plan: Plan;
  readonly list: readonly Channel[];
  readonly when: { readonly mode: Mode };
  readonly requesting: boolean;
  readonly edited: { readonly post: Post; readonly changed: boolean } | undefined;
}

function consentChannels({ plan, list }: ConsentScope): Channel[] {
  return list.filter(
    (channel) =>
      providerUi(channel.provider).consent === true &&
      plan.destinations.some((d) => d.accountId === channel.id),
  );
}

// An unchanged post whose approval stands binds to it when scheduled, and the approver's choices apply (ADR-0087).
function boundByApproval({ edited }: ConsentScope): boolean {
  return edited !== undefined && edited.post.approval?.state === 'approved' && !edited.changed;
}

function consentMode(scope: ConsentScope, channels: readonly Channel[]): ConsentMode {
  if (channels.length === 0 || scope.when.mode === 'draft') return 'none';
  if (scope.requesting) return 'approver';
  return boundByApproval(scope) ? 'bound' : 'panels';
}

export function useComposeConsent(workspaceId: string, scope: ConsentScope): ComposeConsent {
  const channels = consentChannels(scope);
  const mode = consentMode(scope, channels);
  const shown = mode === 'panels' ? channels : [];
  const { entries, given } = useConsents(
    workspaceId,
    shown.map((channel) => ({ id: channel.id, label: channel.displayName })),
  );
  return { mode, entries, given, ready: mode !== 'panels' || given !== null };
}
