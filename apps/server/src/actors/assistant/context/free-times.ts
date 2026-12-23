import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { freeSlots } from '../../../steps/queue/slots.ts';

const TIMES_MAX = 30;

export interface FreeTime {
  readonly at: Temporal.Instant;
  readonly shown: string;
  readonly channels: number[];
}

interface FreeTimesRequest {
  readonly workspaceId: string;
  readonly channelIds: readonly string[];
  readonly now: Temporal.Instant;
}

export async function freeTimes(
  trx: TenantDb,
  { workspaceId, channelIds, now }: FreeTimesRequest,
): Promise<FreeTime[]> {
  const times = new Map<number, FreeTime>();
  for (const [index, accountId] of channelIds.entries()) {
    const ref = { workspaceId, accountId, now, postId: null };
    const { free } = await freeSlots(trx, ref, TIMES_MAX);
    for (const { at, tz } of free) {
      const known = times.get(at.epochMilliseconds);
      if (known === undefined) {
        const shown = at.toZonedDateTimeISO(tz).toString({ smallestUnit: 'minute' });
        times.set(at.epochMilliseconds, { at, shown, channels: [index + 1] });
      } else known.channels.push(index + 1);
    }
  }
  return [...times.values()]
    .sort((a, b) => Temporal.Instant.compare(a.at, b.at))
    .slice(0, TIMES_MAX);
}
