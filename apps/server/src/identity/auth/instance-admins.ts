import { normalizeEmail } from '../../base/config/email-address.ts';

export function isInstanceAdmin(
  admins: readonly string[] | undefined,
  email: string | null,
): boolean {
  return email !== null && (admins ?? []).includes(normalizeEmail(email));
}
