import * as z from 'zod';
import { action, DEADLINE_MS, Id } from './spec.ts';

const CODE_MAX_LENGTH = 64;

export const AUTHENTICATOR_ACTIONS = {
  'totp.start': action({
    input: z.strictObject({ userId: Id }),
    answer: z.strictObject({ seedId: Id, secret: z.string() }),
    deadlineMs: DEADLINE_MS,
  }),
  'totp.check': action({
    input: z.strictObject({ userId: Id, seedId: Id, code: z.string().max(CODE_MAX_LENGTH) }),
    answer: z.strictObject({ step: z.int().nonnegative().nullable() }),
    deadlineMs: DEADLINE_MS,
  }),
} as const;
