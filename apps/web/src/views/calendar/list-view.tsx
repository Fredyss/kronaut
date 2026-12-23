import { m as calendarText } from '../../i18n/calendar.ts';
import { DayNumber } from './day-heading.tsx';
import { EntryCard } from './entry/card.tsx';
import { postText } from './entry/entries.ts';
import type { GridProps } from './grid.ts';
import { PostCheck, useSelectable } from './selection.tsx';

export function ListView({ days, entries, formats, channels, now, mover }: GridProps) {
  const selectable = useSelectable();
  return (
    <ol className="flex flex-col">
      {days.map((day) => {
        const key = day.toString();
        const list = entries.get(key) ?? [];
        return (
          <li
            key={key}
            aria-current={key === now ? 'date' : undefined}
            className="grid gap-3 border-t px-4 py-4 md:grid-cols-[11rem_minmax(0,1fr)] md:px-6"
          >
            <h2
              aria-label={day.toLocaleString(formats.locale, { dateStyle: 'full' })}
              className="flex items-baseline gap-2 self-start text-muted-foreground text-sm"
            >
              <DayNumber
                day={day}
                formats={formats}
                now={now}
                className={
                  key === now ? 'px-2 text-[1.3125rem] leading-7' : 'text-[1.3125rem] leading-7'
                }
              />
              {day.toLocaleString(formats.locale, { weekday: 'long' })}
            </h2>
            {list.length === 0 ? (
              <p className="text-muted-foreground text-sm leading-7">
                {calendarText.calendar_day_empty()}
              </p>
            ) : (
              <ul className="flex min-w-0 max-w-3xl flex-col gap-2.25">
                {list.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3">
                    {selectable ? (
                      <PostCheck post={entry.post} text={postText(entry.post)} />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <EntryCard {...{ entry, formats, channels, mover }} draggable={false} wide />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
