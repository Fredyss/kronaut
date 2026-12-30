import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';

const NAME_MAX = 60;
const SENT_MAX_LENGTH = 500;
const CONTROL = /\p{Cc}/u;

export const PasskeyName = z.string().max(SENT_MAX_LENGTH);

export function passkeyName(sent: string): string {
  const name = sent.normalize('NFC').trim();
  const length = [...name].length;
  if (length === 0 || length > NAME_MAX || CONTROL.test(name)) {
    throw new HttpError('unprocessable', `The name must have 1 to ${NAME_MAX} characters.`, {
      details: [{ path: 'body.name', code: 'name_invalid' }],
    });
  }
  return name;
}
