import { Temporal } from 'temporal-polyfill';

const REST_WINDOW = { hours: 7 * 24 };

export function withinRestWindow(due: Temporal.Instant, published: Temporal.Instant): boolean {
  return Temporal.Instant.compare(due, published.add(REST_WINDOW)) <= 0;
}
