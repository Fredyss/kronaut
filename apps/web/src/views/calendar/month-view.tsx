import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { Temporal } from 'temporal-polyfill';
import { m as calendarText } from '../../i18n/calendar.ts';
import { keptFilter } from '../../records/posts/queries.ts';
import { DayNumber } from './day-heading.tsx';
import { EntryLine } from './entry/line.tsx';
import { DROP_OVER, type GridProps } from './grid.ts';
import { NewPost } from './new-post.tsx';

const MONTH_ENTRIES = 3;

function MonthDay({ day, ...props }: GridProps & { readonly day: Temporal.PlainDate }) {
  const { entries, formats, channels, current, now, clock, mover } = props;
  const key = day.toString();
  const list = entries.get(key) ?? [];
  const hidden = list.length - MONTH_ENTRIES;
  return (
    <li
      aria-current={key === now ? 'date' : undefined}
      className={cn(
        'relative flex min-h-24 min-w-0 flex-col gap-1 border-t p-1 md:min-h-36 md:gap-1.5 md:p-2 [&:not(:nth-child(7n+1))]:border-l',
        day.month !== current.month && 'bg-muted/50',
        mover.over === key && DROP_OVER,
      )}
      {...mover.target(key)}
    >
      <h2
        aria-label={day.toLocaleString(formats.locale, { dateStyle: 'full' })}
        className="flex px-1 text-sm"
      >
        <DayNumber
          day={day}
          formats={formats}
          now={now}
          className={key === now ? '-ml-1 px-1.5' : ''}
        />
      </h2>
      <ul className="flex flex-col gap-1 empty:hidden">
        {list.slice(0, MONTH_ENTRIES).map((entry) => (
          <li key={entry.id}>
            <EntryLine {...{ entry, formats, channels, mover }} draggable />
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <Link
          to="/"
          search={(prev) => ({ view: 'week', date: key, ...keptFilter(prev) })}
          className="rounded-sm px-1 text-muted-foreground text-xs hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
        >
          {calendarText.calendar_more({ count: hidden })}
        </Link>
      ) : null}
      <NewPost
        day={day}
        formats={formats}
        clock={clock}
        className="items-center rounded-md max-md:min-h-11 max-md:flex-1 md:absolute md:top-0.5 md:right-0.5 md:size-8"
      />
    </li>
  );
}

export function MonthGrid(props: GridProps) {
  const { days, formats } = props;
  return (
    <div className="flex flex-1 flex-col border-t">
      <div className="grid grid-cols-7" aria-hidden="true">
        {days.slice(0, 7).map((day) => (
          <span key={day.toString()} className="px-2 py-2 text-muted-foreground text-sm md:px-3">
            {day.toLocaleString(formats.locale, { weekday: 'short' })}
          </span>
        ))}
      </div>
      <ol className="grid flex-1 grid-cols-7">
        {days.map((day) => (
          <MonthDay key={day.toString()} day={day} {...props} />
        ))}
      </ol>
    </div>
  );
}
