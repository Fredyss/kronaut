import { toDate } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';

export interface PullDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

export type Counts = Record<
  | 'channels'
  | 'pulled'
  | 'snapshots'
  | 'done'
  | 'retried'
  | 'stopped'
  | 'skipped'
  | 'unreadable'
  | 'followerChecks'
  | 'followers'
  | 'failed',
  number
>;

export interface Run {
  readonly deps: PullDeps;
  readonly observedAt: Date;
  readonly counts: Counts;
}

function utcDay(at: Date): string {
  return at.toISOString().slice(0, 10);
}

export function utcDayOf(now: Temporal.Instant): { readonly at: Date; readonly day: string } {
  const at = toDate(now);
  return { at, day: utcDay(at) };
}

export function inAnHour(now: Temporal.Instant): Date {
  return toDate(now.add({ hours: 1 }));
}

export function errorFields(err: unknown): { readonly kind: string; readonly code?: string } {
  if (!(err instanceof Error)) return { kind: typeof err };
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? { kind: err.name, code } : { kind: err.name };
}
