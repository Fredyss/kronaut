import type { ReviewLinksCreateData } from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';

export type LinkLanguage = 'en' | 'sk' | 'cs';
export type ShareField = 'email' | 'expiry';
export type ShareProblem = 'email_missing' | 'email_invalid' | 'expiry_range';

export interface ShareDraft {
  readonly email: string;
  readonly name: string;
  readonly canComment: boolean;
  readonly canDecide: boolean;
  readonly language: LinkLanguage;
  readonly expiresOn: string;
}

export type CreateBody = ReviewLinksCreateData['body'];

const DEFAULT_DAYS = 14;
const LAST_DAY = 89;
const WINDOW_MAX_HOURS = 24 * 90;
export const LINK_POSTS_MAX = 100;
export const NAME_MAX = 200;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emptyDraft(language: LinkLanguage, today: Temporal.PlainDate): ShareDraft {
  return {
    email: '',
    name: '',
    canComment: true,
    canDecide: false,
    language,
    expiresOn: today.add({ days: DEFAULT_DAYS }).toString(),
  };
}

function endOfDay(day: Temporal.PlainDate, timeZone: string): Temporal.ZonedDateTime {
  return day.add({ days: 1 }).toZonedDateTime(timeZone).subtract({ seconds: 1 });
}

// The server measures 90 × 24 h from now; across a fall-back the end of day 89 can lie an hour past it.
export function expiryBounds(now: Temporal.ZonedDateTime) {
  const today = now.toPlainDate();
  const limit = now.add({ hours: WINDOW_MAX_HOURS });
  const last = today.add({ days: LAST_DAY });
  const fits = Temporal.ZonedDateTime.compare(endOfDay(last, now.timeZoneId), limit) <= 0;
  return { min: today.toString(), max: (fits ? last : last.subtract({ days: 1 })).toString() };
}

function inRange(value: string, now: Temporal.ZonedDateTime): boolean {
  let day: Temporal.PlainDate;
  try {
    day = Temporal.PlainDate.from(value, { overflow: 'reject' });
  } catch {
    return false;
  }
  const { min, max } = expiryBounds(now);
  return (
    Temporal.PlainDate.compare(day, Temporal.PlainDate.from(min)) >= 0 &&
    Temporal.PlainDate.compare(day, Temporal.PlainDate.from(max)) <= 0
  );
}

export function shareProblems(
  draft: ShareDraft,
  now: Temporal.ZonedDateTime,
): Partial<Record<ShareField, ShareProblem>> {
  const email = draft.email.trim();
  return {
    ...(email === ''
      ? { email: 'email_missing' as const }
      : EMAIL.test(email)
        ? {}
        : { email: 'email_invalid' as const }),
    ...(inRange(draft.expiresOn, now) ? {} : { expiry: 'expiry_range' as const }),
  };
}

export function shareBody(
  draft: ShareDraft,
  postIds: readonly string[],
  timeZone: string,
): CreateBody {
  const name = draft.name.normalize('NFC').trim();
  return {
    postIds: [...postIds],
    inviteeEmail: draft.email.trim(),
    ...(name === '' ? {} : { inviteeName: name }),
    canComment: draft.canComment,
    canDecide: draft.canDecide,
    language: draft.language,
    expiresAt: endOfDay(Temporal.PlainDate.from(draft.expiresOn), timeZone).toString({
      timeZoneName: 'never',
    }),
  };
}

export function reviewUrl(origin: string, token: string): string {
  return `${origin}/review#${token}`;
}
