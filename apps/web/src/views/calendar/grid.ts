import type { Temporal } from 'temporal-polyfill';
import type { Formats } from '../../base/locale/formats.ts';
import type { Entry } from './entry/entries.ts';
import type { Channels } from './entry/state.ts';
import type { Mover } from './use-mover.ts';

export const DROP_OVER = 'bg-accent/60 outline-2 outline-dashed outline-ring -outline-offset-4';

export interface GridProps {
  readonly days: readonly Temporal.PlainDate[];
  readonly entries: ReadonlyMap<string, readonly Entry[]>;
  readonly formats: Formats;
  readonly channels: Channels;
  readonly current: Temporal.PlainDate;
  readonly now: string;
  readonly clock: Temporal.Instant;
  readonly mover: Mover;
}
