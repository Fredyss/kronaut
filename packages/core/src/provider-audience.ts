import type { Temporal } from 'temporal-polyfill';
import type { RefreshInput } from './provider-contract.ts';
import type { ProviderError } from './provider-error.ts';

export const AUDIENCE_KEEP_HOURS = 48;

export interface ProviderAudience {
  readonly scope?: string;
  // The capability of a connected channel that says whether the scope was granted.
  readonly capability?: string;
  // How long a comment may stay after it was last seen. Kronaut's own limit holds when this is longer.
  readonly keepHours?: number;
}

export interface AudienceInput<C> extends RefreshInput<C> {
  readonly remoteId: string;
}

export interface AudienceReply {
  readonly id: string;
  readonly own: boolean;
  readonly authorId?: string;
  readonly authorName?: string;
  readonly text: string;
  readonly writtenAt: Temporal.Instant;
}

export interface AudienceThread extends AudienceReply {
  readonly replies: readonly AudienceReply[];
  readonly moreReplies: boolean;
}

export interface AudienceRead {
  readonly threads: readonly AudienceThread[];
  // The post has more comments than one read takes.
  readonly more: boolean;
  // Set when a later page failed. What came before it still counts as seen.
  readonly stoppedBy?: ProviderError;
}

export function audienceKeepHours(audience: ProviderAudience): number {
  return Math.min(audience.keepHours ?? AUDIENCE_KEEP_HOURS, AUDIENCE_KEEP_HOURS);
}

export function audienceGranted(audience: ProviderAudience, capabilities: unknown): boolean {
  const { capability } = audience;
  if (capability === undefined) return true;
  if (typeof capabilities !== 'object' || capabilities === null) return false;
  return (capabilities as Readonly<Record<string, unknown>>)[capability] === true;
}
