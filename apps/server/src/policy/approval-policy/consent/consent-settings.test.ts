import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { missingConsent, parseConsent } from './consent-settings.ts';
import { CONSENT, ConsentTestSettings } from './testing.ts';

describe('missingConsent', () => {
  it('names every choice a person must make', () => {
    expect(missingConsent(ConsentTestSettings, 'destinations.2.consent')).toEqual([
      { path: 'destinations.2.consent.privacyLevel', code: 'setting_required' },
      { path: 'destinations.2.consent.allowComment', code: 'setting_required' },
    ]);
  });

  it('points at the consent itself when the schema names no field', () => {
    const schema = z.string();
    expect(missingConsent(schema, 'body.consent.dest_1')).toEqual([
      { path: 'body.consent.dest_1', code: 'setting_required' },
    ]);
  });
});

describe('parseConsent', () => {
  it('keeps the parsed choices', () => {
    expect(parseConsent(ConsentTestSettings, CONSENT, 'body.consent.d')).toEqual({
      kind: 'parsed',
      settings: CONSENT,
    });
  });

  it('reports a missing choice as setting_required and a wrong one by its own code', () => {
    const parsed = parseConsent(ConsentTestSettings, { privacyLevel: 'FRIENDS' }, 'body.consent.d');
    expect(parsed).toEqual({
      kind: 'invalid',
      details: [
        { path: 'body.consent.d.privacyLevel', code: 'invalid_value' },
        { path: 'body.consent.d.allowComment', code: 'setting_required' },
      ],
    });
  });

  it('reports a refinement at its field', () => {
    const schema = ConsentTestSettings.refine(
      (v) => v.privacyLevel !== 'SELF_ONLY' || !v.allowComment,
      {
        path: ['allowComment'],
      },
    );
    const parsed = parseConsent(schema, { privacyLevel: 'SELF_ONLY', allowComment: true }, 'c');
    expect(parsed).toEqual({
      kind: 'invalid',
      details: [{ path: 'c.allowComment', code: 'custom' }],
    });
  });
});
