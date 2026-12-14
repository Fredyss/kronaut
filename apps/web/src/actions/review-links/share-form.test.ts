import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { emptyDraft, shareBody, shareProblems } from './share-form.ts';

const TODAY = Temporal.PlainDate.from('2026-12-14');

function draft(change: Partial<ReturnType<typeof emptyDraft>> = {}) {
  return { ...emptyDraft('sk', TODAY), email: 'client@example.test', ...change };
}

describe('shareProblems', () => {
  it('accepts a filled draft', () => {
    expect(shareProblems(draft(), TODAY)).toEqual({});
  });

  it('asks for an email and refuses one that is not an address', () => {
    expect(shareProblems(draft({ email: '  ' }), TODAY).email).toBe('email_missing');
    expect(shareProblems(draft({ email: 'client' }), TODAY).email).toBe('email_invalid');
  });

  it('takes days from today to day 89, and nothing outside', () => {
    const at = (expiresOn: string) => shareProblems(draft({ expiresOn }), TODAY).expiry;
    expect(at('2026-12-14')).toBeUndefined();
    expect(at('2027-03-13')).toBeUndefined();
    expect(at('2027-03-14')).toBe('expiry_range');
    expect(at('2026-12-13')).toBe('expiry_range');
    expect(at('2026-02-30')).toBe('expiry_range');
    expect(at('')).toBe('expiry_range');
  });
});

describe('shareBody', () => {
  it('ends the link with the chosen day in the reader zone and drops an empty name', () => {
    const body = shareBody(
      draft({ email: ' client@example.test ', name: '  ', expiresOn: '2026-12-28' }),
      ['post_1', 'post_2'],
      'Europe/Bratislava',
    );
    expect(body).toEqual({
      postIds: ['post_1', 'post_2'],
      inviteeEmail: 'client@example.test',
      canComment: true,
      canDecide: false,
      language: 'sk',
      expiresAt: '2026-12-28T23:59:59+01:00',
    });
  });

  it('sends the name trimmed and in NFC', () => {
    const body = shareBody(draft({ name: ' Zuzana Kováčová ' }), ['post_1'], 'UTC');
    expect(body.inviteeName).toBe('Zuzana Kováčová'.normalize('NFC'));
  });
});
