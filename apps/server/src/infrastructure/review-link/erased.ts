const ERASED_DOMAIN = '@erased.invalid';

// As is_erased_address in the database.
export function isErasedAddress(email: string): boolean {
  return email.toLowerCase().endsWith(ERASED_DOMAIN);
}
