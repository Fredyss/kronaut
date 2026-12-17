import type { PublishContext } from '@kronaut/core';
import { type ErrorFacts, fail, type GraphFailure, NotReady } from '../_kit/meta-graph-call.ts';
import type { PublicRefusal } from '../_kit/public-refusal.ts';

export const QUOTA_RESET_MS = 60 * 60 * 1000;

const RECREATE_SUBCODES = new Set([2207003, 2207020, 2207052, 2207053]);
const AUTH_EXPIRED_SUBCODES = new Set([2207005, 2207006]);
export const PERMANENT_SUBCODES: ReadonlyMap<number, string> = new Map([
  [2207050, 'account_restricted'],
  [2207051, 'suspected_spam'],
  [2207010, 'caption_too_long'],
  [2207026, 'video_format_unsupported'],
]);
const SUBCODE_TEMPORARY = 2207008;
const SUBCODE_NOT_READY = 2207027;
const SUBCODE_PUBLISH_CAP = 2207042;

const unverifiedRate = (code: number): PublicRefusal => ({
  kind: 'rate_limited',
  code,
  basis: {
    kind: 'unverified',
    question: `pf:123 lists code ${code} for Pages: does it reach media_publish?`,
  },
});
const retryableSubcode = (subcode: number): PublicRefusal => ({
  kind: 'transient',
  subcode,
  basis: { kind: 'unverified', question: 'pf:49, pf:70 call it retryable, not on which call' },
});

export const PUBLISH_REFUSALS: readonly PublicRefusal[] = [
  {
    kind: 'rate_limited',
    status: 429,
    basis: { kind: 'unverified', question: 'no Instagram fact names a 429 on media_publish' },
  },
  ...[4, 17, 32, 613].map(unverifiedRate),
  {
    kind: 'rate_limited',
    subcode: SUBCODE_PUBLISH_CAP,
    basis: { kind: 'documented', fact: 'pf:45: the cap error is 9/2207042' },
  },
  {
    kind: 'transient',
    subcode: SUBCODE_TEMPORARY,
    basis: { kind: 'resend_rechecks', fact: 'pf:50: retry only if the container is not PUBLISHED' },
  },
  {
    kind: 'transient',
    subcode: SUBCODE_NOT_READY,
    basis: { kind: 'documented', fact: 'pf:37: 9007/2207027 means not ready yet' },
  },
  {
    kind: 'transient',
    subcode: 2207020,
    basis: { kind: 'documented', fact: 'pf:49: the container expired, create a new one' },
  },
  ...[2207003, 2207053, 2207052].map(retryableSubcode),
];

export function classifyInstagram(
  ctx: PublishContext,
  { codes: { subcode }, isPublic, withDetail }: ErrorFacts,
): GraphFailure | NotReady | undefined {
  if (subcode === undefined) return undefined;
  if (RECREATE_SUBCODES.has(subcode)) return fail({ kind: 'transient', ...withDetail }, true);
  if (subcode === SUBCODE_TEMPORARY) return fail({ kind: 'transient', ...withDetail });
  if (subcode === SUBCODE_NOT_READY)
    return isPublic ? fail({ kind: 'transient', ...withDetail }) : new NotReady();
  const known = PERMANENT_SUBCODES.get(subcode);
  if (known !== undefined) return fail({ kind: 'permanent', code: known, ...withDetail });
  if (subcode === SUBCODE_PUBLISH_CAP)
    return fail({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: ctx.now().add({ milliseconds: QUOTA_RESET_MS }),
    });
  if (AUTH_EXPIRED_SUBCODES.has(subcode)) return fail({ kind: 'auth_expired' });
  return undefined;
}
