import * as z from 'zod';

export const PRIVACY_LEVELS = [
  'PUBLIC_TO_EVERYONE',
  'MUTUAL_FOLLOW_FRIENDS',
  'FOLLOWER_OF_CREATOR',
  'SELF_ONLY',
] as const;

export const BRANDED_CONTENT_PRIVATE = 'branded_content_private';

export const tiktokConsent = z
  .object({
    privacyLevel: z.enum(PRIVACY_LEVELS),
    allowComment: z.boolean(),
    allowDuet: z.boolean(),
    allowStitch: z.boolean(),
    disclosure: z.object({ yourBrand: z.boolean(), brandedContent: z.boolean() }),
  })
  .superRefine((consent, issues) => {
    if (consent.disclosure.brandedContent && consent.privacyLevel === 'SELF_ONLY')
      issues.addIssue({ code: 'custom', path: ['disclosure'], message: BRANDED_CONTENT_PRIVATE });
  });
export type TiktokConsent = z.infer<typeof tiktokConsent>;

export type Interaction = 'allowComment' | 'allowDuet' | 'allowStitch';
