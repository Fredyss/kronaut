const PROFILE_TEXT_MAX = 500;

// The network sends this text. Normalizing a long run of combining marks takes quadratic time, so it is cut first.
export function profileText(value: string): string {
  return value.slice(0, PROFILE_TEXT_MAX).toWellFormed().normalize('NFC');
}
