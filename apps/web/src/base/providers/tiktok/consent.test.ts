import { describe, expect, it } from 'vitest';
import { type ConsentChoices, consentFrom, type LiveOptions, NO_CHOICES } from './consent.ts';

const LEVELS = ['PUBLIC_TO_EVERYONE', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'];

function live(patch: Partial<LiveOptions> = {}): LiveOptions {
  return {
    nickname: 'ada',
    avatarUrl: null,
    options: { privacyLevel: LEVELS.map((value) => ({ value, label: value })) },
    disabled: [],
    maxVideoDurationSec: 600,
    appReviewed: true,
    ...patch,
  };
}

const PUBLIC: ConsentChoices = { ...NO_CHOICES, privacyLevel: 'PUBLIC_TO_EVERYONE' };

describe('consentFrom', () => {
  it('gives nothing before the options are read or a privacy level is picked', () => {
    expect(consentFrom(PUBLIC, undefined)).toBeNull();
    expect(consentFrom(NO_CHOICES, live())).toBeNull();
  });

  it('refuses a privacy level TikTok did not offer', () => {
    expect(
      consentFrom({ ...NO_CHOICES, privacyLevel: 'MUTUAL_FOLLOW_FRIENDS' }, live()),
    ).toBeNull();
    const unaudited = live({ appReviewed: false });
    expect(consentFrom(PUBLIC, unaudited)).toBeNull();
    expect(consentFrom({ ...PUBLIC, privacyLevel: 'SELF_ONLY' }, unaudited)).not.toBeNull();
  });

  it('needs a kind once disclosure is on', () => {
    expect(consentFrom({ ...PUBLIC, disclose: true }, live())).toBeNull();
  });

  it('refuses branded content that is private', () => {
    const branded = { ...NO_CHOICES, disclose: true, brandedContent: true };
    expect(consentFrom({ ...branded, privacyLevel: 'SELF_ONLY' }, live())).toBeNull();
    expect(consentFrom({ ...branded, privacyLevel: 'PUBLIC_TO_EVERYONE' }, live())).toEqual({
      privacyLevel: 'PUBLIC_TO_EVERYONE',
      allowComment: false,
      allowDuet: false,
      allowStitch: false,
      disclosure: { yourBrand: false, brandedContent: true },
    });
  });

  it('sends every field, with turned-off interactions and an off disclosure as false', () => {
    const choices = {
      ...PUBLIC,
      allowComment: true,
      allowDuet: true,
      yourBrand: true,
      brandedContent: true,
    };
    expect(consentFrom(choices, live({ disabled: ['allowDuet'] }))).toEqual({
      privacyLevel: 'PUBLIC_TO_EVERYONE',
      allowComment: true,
      allowDuet: false,
      allowStitch: false,
      disclosure: { yourBrand: false, brandedContent: false },
    });
  });
});
