import type { CliLocale } from '@kronaut/i18n/cli';
import type { Temporal } from 'temporal-polyfill';
import { messages } from './context.ts';

export function gigabytes(
  locale: CliLocale,
  bytes: number,
  roundingMode: 'ceil' | 'floor',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'gigabyte',
    maximumFractionDigits: 1,
    roundingMode,
  }).format(bytes / 1e9);
}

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

const CONTROL = /\p{C}/gu;

// A name in the database must not add lines or codes for the terminal.
export function section(title: string, lines: readonly string[]): string {
  const shown = lines.length === 0 ? [messages.list_none({})] : lines;
  return [title, ...shown.map((line) => `  ${line.replaceAll(CONTROL, '?')}`)].join('\n');
}
