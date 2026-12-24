import { HttpError } from '../../../base/http/errors.ts';
import { LOCKED_OUT, type Refusal } from '../reauth.ts';

export function proofError({ revoked, message }: Refusal): HttpError {
  if (revoked) return new HttpError('unauthenticated', LOCKED_OUT);
  return new HttpError('unprocessable', message, {
    details: [{ path: 'body.password', code: 'incorrect' }],
  });
}
