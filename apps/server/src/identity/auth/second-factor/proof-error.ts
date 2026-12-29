import { HttpError } from '../../../base/http/errors.ts';

export const LOCKED_OUT = 'Too many failed attempts: sign in again.';

export interface Refusal {
  readonly kind: 'typed' | 'passkey';
  readonly message: string;
  readonly revoked: boolean;
}

export const PASSKEY_REFUSED: Refusal = {
  kind: 'passkey',
  message: "That passkey didn't work. Try again, or confirm another way.",
  revoked: false,
};

export function proofError(
  { kind, revoked, message }: Refusal,
  typedAt: 'body.password' | 'body.currentPassword' = 'body.password',
): HttpError {
  if (revoked) return new HttpError('unauthenticated', LOCKED_OUT);
  const wrong =
    kind === 'passkey'
      ? { path: 'body.passkey', code: 'passkey_refused' }
      : { path: typedAt, code: 'incorrect' };
  return new HttpError('unprocessable', message, { details: [wrong] });
}
