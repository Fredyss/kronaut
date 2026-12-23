import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../../base/http/errors.ts';

export const RUNNING_MINUTES_MAX = 10;
const RUNNING_MAX = 3;
const RUNNING_WAIT_SECONDS = 5;

export interface Caller {
  readonly workspaceId: string;
  readonly userId: string;
}

interface Window {
  readonly of: 'member' | 'workspace';
  readonly hours: number;
  readonly runs: number;
}

const WINDOWS: readonly Window[] = [
  { of: 'member', hours: 1, runs: 30 },
  { of: 'member', hours: 24, runs: 60 },
  { of: 'workspace', hours: 24, runs: 200 },
];

function startedSince(trx: TenantDb, { workspaceId }: Caller, since: Temporal.Instant) {
  return trx
    .selectFrom('assistant_runs')
    .where('workspace_id', '=', workspaceId)
    .where('created_at', '>', toDate(since));
}

async function runningWait(trx: TenantDb, caller: Caller, now: Temporal.Instant) {
  const { running } = await startedSince(
    trx,
    caller,
    now.subtract({ minutes: RUNNING_MINUTES_MAX }),
  )
    .select((eb) => eb.fn.countAll<string>().as('running'))
    .where('user_id', '=', caller.userId)
    .where('state', '=', 'running')
    .executeTakeFirstOrThrow();
  return Number(running) < RUNNING_MAX ? 0 : RUNNING_WAIT_SECONDS;
}

// The wait ends when the run that fills the last place grows old enough to leave the window.
async function windowWait(
  trx: TenantDb,
  caller: Caller,
  { now, window }: { readonly now: Temporal.Instant; readonly window: Window },
) {
  const query = startedSince(trx, caller, now.subtract({ hours: window.hours }));
  const own = window.of === 'member' ? query.where('user_id', '=', caller.userId) : query;
  const filling = await own
    .select('created_at')
    .orderBy('created_at', 'desc')
    .offset(window.runs - 1)
    .limit(1)
    .executeTakeFirst();
  if (filling === undefined) return 0;
  const leaves = filling.created_at.getTime() + window.hours * 3_600_000;
  return Math.max(1, Math.ceil((leaves - now.epochMilliseconds) / 1000));
}

export async function refuseOverLimit(
  trx: TenantDb,
  caller: Caller,
  now: Temporal.Instant,
): Promise<void> {
  const waits = [await runningWait(trx, caller, now)];
  for (const window of WINDOWS) waits.push(await windowWait(trx, caller, { now, window }));
  const retryAfterSeconds = Math.max(...waits);
  if (retryAfterSeconds === 0) return;
  throw new HttpError('rate_limited', 'The assistant was asked too often. Try again later.', {
    retryAfterSeconds,
  });
}
