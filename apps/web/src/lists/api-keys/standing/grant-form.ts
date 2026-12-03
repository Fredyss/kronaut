import { Temporal } from 'temporal-polyfill';
import { browserTimeZone } from '../../../base/locale/browser.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { ApiKey } from '../queries.ts';

export type GrantProblem = 'channel' | 'date_past' | 'date_far' | 'cap';

const LAST_DAY_AHEAD = 89;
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

export function windowEndOf(endDate: string): string {
  return Temporal.PlainDate.from(endDate)
    .add({ days: 1 })
    .toZonedDateTime(browserTimeZone())
    .toString({ timeZoneName: 'never' });
}
