import { Temporal } from 'temporal-polyfill';
import { browserTimeZone } from '../../../base/locale/browser.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { ApiKey } from '../queries.ts';

export type GrantProblem = 'channel' | 'date_past' | 'date_far' | 'cap';

const LAST_DAY_AHEAD = 89;
const WINDOW_MAX_HOURS = 24 * 90;
const DAILY_CAP_MAX = 20;

interface GrantInput {
  readonly channelId: string;
  readonly endDate: string;
  readonly dailyCap: string;
  readonly today: string;
}

function dateProblem(endDate: string, today: string): GrantProblem | null {
  let end: Temporal.PlainDate;
  try {
    end = Temporal.PlainDate.from(endDate);
  } catch {
    return 'date_past';
  }
  const first = Temporal.PlainDate.from(today);
  if (Temporal.PlainDate.compare(end, first) < 0) return 'date_past';
  const last = first.add({ days: LAST_DAY_AHEAD });
  return Temporal.PlainDate.compare(end, last) > 0 ? 'date_far' : null;
}

function capValid(value: string): boolean {
  const text = value.trim();
  const cap = /^[0-9]{1,2}$/.test(text) ? Number(text) : Number.NaN;
  return cap >= 1 && cap <= DAILY_CAP_MAX;
}

export function grantProblem(input: GrantInput): GrantProblem | null {
  if (input.channelId === '') return 'channel';
  return dateProblem(input.endDate, input.today) ?? (capValid(input.dailyCap) ? null : 'cap');
}

export function keyChannels(apiKey: ApiKey, channels: readonly Channel[]): Channel[] {
  const { access } = apiKey;
  if (apiKey.resourceScope === 'workspace' || access === null) return [...channels];
  return channels.filter(
    (channel) =>
      access.accountIds.includes(channel.id) ||
      (channel.brandId !== null && access.brandIds.includes(channel.brandId)),
  );
}

// The server allows 90 × 24 h from now; across a DST fall-back the next local midnight lies up to an hour past it.
export function windowEndOf(endDate: string, now: Temporal.Instant): string {
  const timeZone = browserTimeZone();
  const end = Temporal.PlainDate.from(endDate).add({ days: 1 }).toZonedDateTime(timeZone);
  const latest = now
    .add({ hours: WINDOW_MAX_HOURS })
    .toZonedDateTimeISO(timeZone)
    .round({ smallestUnit: 'minute', roundingMode: 'floor' });
  const sent = Temporal.ZonedDateTime.compare(end, latest) > 0 ? latest : end;
  return sent.toString({ timeZoneName: 'never' });
}
