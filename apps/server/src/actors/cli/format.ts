import type { CliLocale } from '@kronaut/i18n/cli';
import type { Temporal } from 'temporal-polyfill';

export function moment(locale: CliLocale, at: Temporal.Instant): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(at.epochMilliseconds);
}
