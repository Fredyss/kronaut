import { isUnproven } from './refusal.ts';

export interface SentPart {
  readonly state: string;
  readonly basis: string | null;
  readonly social_account_id: string;
  readonly provider: string;
  readonly publish_type: string;
  readonly content_hash: Buffer | null;
  readonly frozen_at: Date | null;
  readonly send_id: string | null;
  readonly refusal: unknown;
  readonly resent: boolean;
}

export interface SendTarget {
  readonly social_account_id: string;
  readonly provider: string;
  readonly publish_type: string;
  readonly content_hash: Buffer | null;
  readonly frozen_at: Date | null;
  readonly resend_send_id: string | null;
}

// free: may be sent. retry: may be live, but the network refused it and the same schedule tries again. resend: may be live, and a person confirmed one more send. held: may be live or is live.
// invalid: belongs to another channel or to other content that is live.
export type Standing = 'free' | 'retry' | 'resend' | 'held' | 'invalid';

export function sameChannel(part: SentPart, target: SendTarget): boolean {
  return (
    part.social_account_id === target.social_account_id &&
    part.provider === target.provider &&
    part.publish_type === target.publish_type
  );
}

export function sameContent(part: SentPart, target: SendTarget): boolean {
  if (part.content_hash === null || target.content_hash === null) return false;
  return part.content_hash.equals(target.content_hash);
}

// Only the same schedule: a new one starts without the working state that the network is asked with.
function mayTryAgain(part: SentPart, target: SendTarget): boolean {
  return (
    !part.resent &&
    isUnproven(part.refusal) &&
    part.frozen_at?.getTime() === target.frozen_at?.getTime() &&
    sameContent(part, target)
  );
}

export function standingOf(part: SentPart | undefined, target: SendTarget): Standing {
  if (part === undefined) return 'free';
  if (!sameChannel(part, target)) {
    return part.state === 'ready' && part.basis !== 'absent' ? 'free' : 'invalid';
  }
  if (part.state === 'ready') return 'free';
  if (part.state === 'open') {
    if (part.send_id === target.resend_send_id) return 'resend';
    return mayTryAgain(part, target) ? 'retry' : 'held';
  }
  return part.content_hash === null || sameContent(part, target) ? 'held' : 'invalid';
}
