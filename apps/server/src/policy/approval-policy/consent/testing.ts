import * as z from 'zod';

export const ConsentTestSettings = z.object({
  privacyLevel: z.enum(['PUBLIC_TO_EVERYONE', 'SELF_ONLY']),
  allowComment: z.boolean(),
});

export const CONSENT = { privacyLevel: 'SELF_ONLY', allowComment: false } as const;

export const MISSING_FIELDS = ['privacyLevel', 'allowComment'] as const;
