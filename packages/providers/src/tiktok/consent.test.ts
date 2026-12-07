import { describe, expect, it } from 'vitest';
import { BRANDED_CONTENT_PRIVATE, tiktokConsent } from './consent.ts';
import { CONSENT } from './testing.ts';

describe('tiktok consent', () => {
  it('accepts a full set of choices as given', () => {
    expect(tiktokConsent.parse(CONSENT)).toEqual(CONSENT);
  });

  it.each(['privacyLevel', 'allowComment', 'allowDuet', 'allowStitch', 'disclosure'])(
    'has no default for %s',
    (field) => {
      const { [field as keyof typeof CONSENT]: _, ...rest } = CONSENT;
      const result = tiktokConsent.safeParse(rest);
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
    },
  );

  it('refuses a privacy level TikTok does not define', () => {
    expect(tiktokConsent.safeParse({ ...CONSENT, privacyLevel: 'FRIENDS' }).success).toBe(false);
  });

  it('refuses branded content that only the creator can see, on disclosure', () => {
    const result = tiktokConsent.safeParse({
      ...CONSENT,
      privacyLevel: 'SELF_ONLY',
      disclosure: { yourBrand: false, brandedContent: true },
    });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        code: 'custom',
        path: ['disclosure'],
        message: BRANDED_CONTENT_PRIVATE,
      }),
    ]);
  });

  it('allows your brand on a private post, and branded content on a public one', () => {
    const own = { yourBrand: true, brandedContent: false };
    const paid = { yourBrand: true, brandedContent: true };
    expect(
      tiktokConsent.safeParse({ ...CONSENT, privacyLevel: 'SELF_ONLY', disclosure: own }).success,
    ).toBe(true);
    expect(
      tiktokConsent.safeParse({ ...CONSENT, privacyLevel: 'PUBLIC_TO_EVERYONE', disclosure: paid })
        .success,
    ).toBe(true);
  });
});
