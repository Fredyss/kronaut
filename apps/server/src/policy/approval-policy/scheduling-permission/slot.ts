import type { Schedule } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';

export interface ApprovedSlot {
  readonly shownLocal: string;
  readonly shownTz: string;
  readonly toleranceMin: number;
}

export function withinApprovedSchedule(
  schedule: Pick<Schedule, 'local' | 'tz'>,
  slot: ApprovedSlot,
): boolean {
  if (schedule.tz !== slot.shownTz) return false;
  const shown = Temporal.PlainDateTime.from(slot.shownLocal.replace(' ', 'T'));
  const seconds = schedule.local.since(shown, { largestUnit: 'second' }).total('second');
  return Math.abs(seconds) <= slot.toleranceMin * 60;
}
