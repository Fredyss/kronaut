import { Temporal } from 'temporal-polyfill';

export function hasPassed(local: Temporal.PlainDateTime, tz: string): boolean {
  const at = local.toZonedDateTime(tz).toInstant();
  return Temporal.Instant.compare(at, Temporal.Now.instant()) <= 0;
}
