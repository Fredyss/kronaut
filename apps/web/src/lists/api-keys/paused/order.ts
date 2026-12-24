import { Temporal } from 'temporal-polyfill';
import type { StandingApproval } from '../../../records/standing-approvals/queries.ts';

export function waitsForConfirmation({ paused, agent, windowEnd }: StandingApproval): boolean {
  const over = Temporal.Instant.compare(windowEnd, Temporal.Now.instant()) <= 0;
  return paused && !agent.ended && !over;
}

export function pausedFirst<T>(items: readonly T[], paused: (item: T) => boolean): readonly T[] {
  return [...items.filter(paused), ...items.filter((item) => !paused(item))];
}
