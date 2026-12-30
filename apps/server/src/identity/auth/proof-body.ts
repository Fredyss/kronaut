import * as z from 'zod';
import { PasskeyAnswerSchema } from '../../infrastructure/passkeys/answer.ts';
import { LOGIN_PASSWORD_MAX_LENGTH } from './routes.ts';
import { CODE_MAX_LENGTH } from './second-factor/codes.ts';

export const SessionCode = z.string().max(CODE_MAX_LENGTH).optional();

export const PasskeyProof = { passkey: PasskeyAnswerSchema };

export const TypedProofBody = z.strictObject({
  password: z.string().min(1).max(LOGIN_PASSWORD_MAX_LENGTH),
  code: SessionCode,
});

export const ProofBody = z.union([TypedProofBody, z.strictObject(PasskeyProof)]);

// A session with the 15-minute right may send none.
export const SetupProof = z.union([
  z.strictObject({
    password: z.string().max(LOGIN_PASSWORD_MAX_LENGTH).optional(),
    code: SessionCode,
  }),
  z.strictObject(PasskeyProof),
]);
