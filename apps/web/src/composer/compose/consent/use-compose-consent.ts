import { useState } from 'react';
import type { TiktokConsent } from '../../../base/providers/tiktok/consent.ts';
import { type ConsentEntry, useConsents } from '../../../base/providers/tiktok/use-consents.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { Plan } from '../submit/plan.ts';
import { consentMissing, type SubmitError } from '../submit/submit-error.ts';
import { keepsSlot } from '../submit/submit-opened.ts';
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
  readonly failure: SubmitError | null;
}

function consentChannels({ plan, list }: ConsentScope): Channel[] {
  return list.filter(
    (channel) =>
      providerUi(channel.provider).consent === true &&
      plan.destinations.some((d) => d.accountId === channel.id),
  );
}

// An unchanged post whose approval stands usually binds to it when scheduled, and the approver's choices apply (ADR-0087).
// Only the server knows whether it binds, so a refusal for missing consent switches to the panels.
function boundByApproval({ edited }: ConsentScope, refused: boolean): boolean {
  if (refused || edited === undefined || edited.changed) return false;
  return edited.post.approval?.state === 'approved';
}

// A reschedule takes only a fixed time, so an unchanged asap or queued post can't carry a new consent.
// Once a failed save has unscheduled it, the next save schedules it and can.
function nothingToSend({ edited, when, failure }: ConsentScope): boolean {
  if (failure?.unscheduled || edited === undefined || edited.changed) return false;
  return keepsSlot(edited.post, when.mode);
}

export function consentMode(scope: ConsentScope, channels: readonly Channel[], refused: boolean) {
  if (channels.length === 0 || scope.when.mode === 'draft') return 'none';
  if (scope.requesting) return 'approver';
  if (nothingToSend(scope)) return 'none';
  return boundByApproval(scope, refused) ? 'bound' : 'panels';
}

export function useComposeConsent(workspaceId: string, scope: ConsentScope): ComposeConsent {
  const [refused, setRefused] = useState(false);
  const refusedNow = consentMissing(scope.failure);
  if (refusedNow && !refused) setRefused(true);
  const channels = consentChannels(scope);
  const mode: ConsentMode = consentMode(scope, channels, refused || refusedNow);
  const shown = mode === 'panels' ? channels : [];
  const { entries, given } = useConsents(
    workspaceId,
    shown.map((channel) => ({ id: channel.id, label: channel.displayName })),
  );
  return { mode, entries, given, ready: mode !== 'panels' || given !== null };
}
