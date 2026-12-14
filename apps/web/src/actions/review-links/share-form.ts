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

export const DEFAULT_DAYS = 14;
// The server allows 90 days from now; the end of day 89 always stays inside that.
export const LAST_DAY = 89;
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

export function expiryBounds(today: Temporal.PlainDate) {
  return { min: today.toString(), max: today.add({ days: LAST_DAY }).toString() };
}

function inRange(value: string, today: Temporal.PlainDate): boolean {
  let day: Temporal.PlainDate;
  try {
    day = Temporal.PlainDate.from(value, { overflow: 'reject' });
  } catch {
    return false;
  }
  const { min, max } = expiryBounds(today);
  return (
    Temporal.PlainDate.compare(day, Temporal.PlainDate.from(min)) >= 0 &&
    Temporal.PlainDate.compare(day, Temporal.PlainDate.from(max)) <= 0
  );
}

export function shareProblems(
  draft: ShareDraft,
  today: Temporal.PlainDate,
): Partial<Record<ShareField, ShareProblem>> {
  const email = draft.email.trim();
  return {
    ...(email === ''
      ? { email: 'email_missing' as const }
      : EMAIL.test(email)
        ? {}
        : { email: 'email_invalid' as const }),
    ...(inRange(draft.expiresOn, today) ? {} : { expiry: 'expiry_range' as const }),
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
    expiresAt: Temporal.PlainDate.from(draft.expiresOn)
      .add({ days: 1 })
      .toZonedDateTime(timeZone)
      .subtract({ seconds: 1 })
      .toString({ timeZoneName: 'never' }),
  };
}

export function reviewUrl(origin: string, token: string): string {
  return `${origin}/review#${token}`;
}
