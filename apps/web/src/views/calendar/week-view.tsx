import { cn } from '@kronaut/ui';
import { m } from '../../base/locale/i18n.ts';
import { DayHeading } from './day-heading.tsx';
import { EntryCard } from './entry/card.tsx';
import { DROP_OVER, type GridProps } from './grid.ts';
import { NewPost } from './new-post.tsx';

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
              <NewPost
                day={day}
                formats={formats}
                clock={clock}
                className="rounded-[0.875rem] max-md:absolute max-md:top-1.5 max-md:right-2 max-md:size-11 max-md:items-center md:min-h-16 md:flex-1 md:pt-6"
              />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
