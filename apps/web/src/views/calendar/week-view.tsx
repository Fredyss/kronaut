import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { Temporal } from 'temporal-polyfill';
import { m } from '../../base/locale/i18n.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { DayHeading } from './day-heading.tsx';
import { EntryCard } from './entry/card.tsx';
import { slotCompose, slotKey } from './entry/entries.ts';
import { DROP_OVER, type GridProps } from './grid.ts';
import { Plus } from './icons.tsx';
import { openingHour, wallClock } from './time.ts';

interface NewPostProps extends Pick<GridProps, 'formats' | 'clock'> {
  readonly day: Temporal.PlainDate;
}

function NewPost({ day, formats, clock }: NewPostProps) {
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
      aria-label={label}
      title={label}
      className="flex justify-center rounded-[0.875rem] text-muted-foreground transition-opacity hover:bg-secondary hover:text-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-foreground max-md:absolute max-md:top-1.5 max-md:right-2 max-md:size-11 max-md:items-center md:min-h-16 md:flex-1 md:pt-6 md:opacity-0 md:hover:opacity-100 md:[@media(hover:none)]:opacity-100"
    >
      <Plus />
    </Link>
  );
}

export function WeekView({ days, entries, formats, channels, now, clock, mover }: GridProps) {
  return (
    <div className="flex flex-1 overflow-x-auto border-t">
      <ol
        aria-label={m.calendar_title()}
        className="flex min-w-0 flex-1 flex-col md:grid md:min-w-[69rem] md:grid-cols-7"
      >
        {days.map((day) => {
          const key = day.toString();
          return (
            <li
              key={key}
              data-day={key}
              aria-current={key === now ? 'date' : undefined}
              className={cn(
                'relative flex min-w-0 flex-col gap-2.25 px-2.25 py-3.5 not-first:border-t md:not-first:border-t-0 md:not-first:border-l',
                mover.over === key && DROP_OVER,
              )}
              {...mover.target(key)}
            >
              <DayHeading day={day} formats={formats} now={now} />
              <ul className="flex flex-col gap-2.25 empty:hidden">
                {entries.get(key)?.map((entry) => (
                  <li key={entry.id}>
                    <EntryCard {...{ entry, formats, channels, mover }} draggable />
                  </li>
                ))}
              </ul>
              <NewPost day={day} formats={formats} clock={clock} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
