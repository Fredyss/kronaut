import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { emptyDraft, expiryBounds, shareBody, shareProblems } from './share-form.ts';

const NOW = Temporal.ZonedDateTime.from('2026-12-14T09:00:00+01:00[Europe/Bratislava]');
const TODAY = NOW.toPlainDate();

function draft(change: Partial<ReturnType<typeof emptyDraft>> = {}) {
  return { ...emptyDraft('sk', TODAY), email: 'client@example.test', ...change };
}

describe('shareProblems', () => {
  it('accepts a filled draft', () => {
    expect(shareProblems(draft(), NOW)).toEqual({});
  });

  it('asks for an email and refuses one that is not an address', () => {
    expect(shareProblems(draft({ email: '  ' }), NOW).email).toBe('email_missing');
    expect(shareProblems(draft({ email: 'client' }), NOW).email).toBe('email_invalid');
  });

  it('takes days from today to day 89, and nothing outside', () => {
    const at = (expiresOn: string) => shareProblems(draft({ expiresOn }), NOW).expiry;
    expect(at('2026-12-14')).toBeUndefined();
    expect(at('2027-03-13')).toBeUndefined();
    expect(at('2027-03-14')).toBe('expiry_range');
    expect(at('2026-12-13')).toBe('expiry_range');
    expect(at('2026-02-30')).toBe('expiry_range');
    expect(at('')).toBe('expiry_range');
  });
});

describe('expiryBounds', () => {
  const at = (iso: string) => expiryBounds(Temporal.ZonedDateTime.from(iso)).max;

  it('offers day 89 when its end is within 90 × 24 h of now', () => {
    expect(at('2027-08-03T12:00:00+02:00[Europe/Bratislava]')).toBe('2027-10-31');
    expect(at('2026-12-14T09:00:00+01:00[Europe/Bratislava]')).toBe('2027-03-13');
  });

  it('stops a day earlier when a fall-back pushes the end of day 89 past the limit', () => {
    expect(at('2027-08-03T00:30:00+02:00[Europe/Bratislava]')).toBe('2027-10-30');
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
