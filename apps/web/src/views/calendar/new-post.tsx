import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { Temporal } from 'temporal-polyfill';
import { preloadEditor } from '../../composer/compose/load.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { slotCompose, slotKey } from './entry/entries.ts';
import type { GridProps } from './grid.ts';
import { Plus } from './icons.tsx';
import { openingHour, wallClock } from './time.ts';

interface NewPostProps extends Pick<GridProps, 'formats' | 'clock'> {
  readonly day: Temporal.PlainDate;
  readonly className: string;
}

export function NewPost({ day, formats, clock, className }: NewPostProps) {
  const hour = openingHour(day, formats.timeZone, clock);
  if (hour === null) return null;
  const label = calendarText.calendar_new_post_at({
    when: formats.slot.format(wallClock(day, hour)),
  });
  return (
    <Link
      to="/"
      search={(prev) => ({
        ...prev,
        ...slotCompose(slotKey(day.toString(), hour), formats.timeZone),
      })}
      state={{ composeHere: true }}
      resetScroll={false}
      onMouseEnter={preloadEditor}
      onFocus={preloadEditor}
      aria-label={label}
      title={label}
      className={cn(
        'flex justify-center text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground',
        className,
      )}
    >
      <Plus />
    </Link>
  );
}
