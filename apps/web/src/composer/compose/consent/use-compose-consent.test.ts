import { ApiRequestError } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { consentMissing, SubmitError } from '../submit/submit-error.ts';
import { consentMode } from './use-compose-consent.ts';

const TIKTOK = [{ id: 'acct_tt', provider: 'tiktok' }] as unknown as Channel[];
const approved = { approval: { state: 'approved' } } as unknown as Post;

function scope(changed: boolean) {
  return {
    plan: { destinations: [] },
    list: [],
    when: { mode: 'instant' },
    requesting: false,
    edited: { post: approved, changed },
    failure: null,
  } as unknown as Parameters<typeof consentMode>[0];
}

describe('composer consent mode', () => {
  it('trusts an unchanged approved post until the server asks for consent', () => {
    expect(consentMode(scope(false), TIKTOK, false)).toBe('bound');
    expect(consentMode(scope(false), TIKTOK, true)).toBe('panels');
    expect(consentMode(scope(true), TIKTOK, false)).toBe('panels');
  });

  it.each([
    ['asap', 'asap'],
    ['queue', 'local_per_destination'],
  ])('offers no panels for an unchanged %s post that stays scheduled', (mode, scheduleMode) => {
    const post = { scheduleMode, destinations: [{ state: 'scheduled' }] };
    const kept = { ...scope(false), when: { mode }, edited: { post, changed: false } };
    const unchanged = kept as unknown as Parameters<typeof consentMode>[0];
    expect(consentMode(unchanged, TIKTOK, false)).toBe('none');
    expect(consentMode(unchanged, TIKTOK, true)).toBe('none');
    const failure = { unscheduled: true } as SubmitError;
    expect(consentMode({ ...unchanged, failure }, TIKTOK, false)).toBe('panels');
  });

  it('reads a refusal for missing consent only from a consent path', () => {
    const refusal = (path: string) =>
      new SubmitError(
        'schedule',
        new ApiRequestError(422, {
          error: {
            code: 'preflight_failed',
            message: '',
            details: [{ path, code: 'setting_required' }],
          },
        }),
        [],
      );
    expect(consentMissing(refusal('destinations.0.consent.privacyLevel'))).toBe(true);
    expect(consentMissing(refusal('destinations.0.settings.board'))).toBe(false);
    expect(consentMissing(null)).toBe(false);
  });
});
