import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { useEffect, useMemo, useRef } from 'react';
import type { Temporal } from 'temporal-polyfill';
import { m } from '../../base/locale/i18n.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { EntryCard } from './entry/card.tsx';
import { byHour, type Entry, slotCompose, slotKey } from './entry/entries.ts';
import { DROP_OVER, type GridProps } from './grid.ts';
import { hourEnded, wallClock } from './time.ts';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const OPENING_HOUR = 7;

function useOpeningScroll(day: string, hour: number) {
  const scroller = useRef<HTMLDivElement>(null);
  const opened = useRef<string | null>(null);
  useEffect(() => {
    const area = scroller.current;
    if (area === null || opened.current === day) return;
    opened.current = day;
    const row = area.querySelector<HTMLElement>(`[data-hour="${hour}"]`);
    if (row !== null) area.scrollTop = row.offsetTop;
  });
  return scroller;
}

interface HourProps extends Pick<GridProps, 'formats' | 'channels' | 'mover'> {
  readonly day: Temporal.PlainDate;
  readonly hour: number;
  readonly list: readonly Entry[];
  readonly past: boolean;
}

function HourCell({ day, hour, list, past, formats, channels, mover }: HourProps) {
  const key = slotKey(day.toString(), hour);
  const label = formats.slot.format(wallClock(day, hour));
  return (
    <td aria-label={label} className="border-t p-0 align-top">
      <div
        data-slot={key}
        className={cn('relative isolate min-h-14 p-1.5', mover.over === key && DROP_OVER)}
        {...(past ? {} : mover.target(key))}
      >
        {past ? null : (
          <Link
            to="/"
            search={(prev) => ({ ...prev, ...slotCompose(key, formats.timeZone) })}
            state={{ composeHere: true }}
            resetScroll={false}
            aria-label={calendarText.calendar_new_post_at({ when: label })}
            className="absolute inset-0 rounded-md hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-foreground"
          />
        )}
        <ul className="grid gap-2.25 empty:hidden xl:grid-cols-2">
          {list.map((entry) => (
            <li key={entry.id} className="min-w-0">
              <EntryCard {...{ entry, formats, channels, mover }} draggable wide />
            </li>
          ))}
        </ul>
      </div>
    </td>
  );
}

export function DayView({ days, entries, formats, channels, now, clock, mover }: GridProps) {
  const slots = useMemo(() => byHour(entries), [entries]);
  const [day] = days;
  const today = day?.toString() === now;
  const opening = today
    ? Math.max(clock.toZonedDateTimeISO(formats.timeZone).hour - 1, 0)
    : OPENING_HOUR;
  const scroller = useOpeningScroll(day?.toString() ?? '', opening);
  if (day === undefined) return null;
  return (
    <div
      ref={scroller}
      className="relative max-h-[calc(100svh-9rem)] min-h-80 flex-1 overflow-y-auto border-t"
    >
      <table
        aria-label={m.calendar_title()}
        className="w-full table-fixed border-separate border-spacing-0"
      >
        <colgroup>
          <col className="w-20" />
          <col />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <td />
            <th scope="col" aria-current={today ? 'date' : undefined}>
              {day.toLocaleString(formats.locale, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </th>
          </tr>
        </thead>
        <tbody>
          {HOURS.map((hour) => {
            const past = hourEnded(day, hour, formats.timeZone, clock);
            return (
              <tr key={hour} data-hour={hour}>
                <th
                  scope="row"
                  className="border-t px-3 pt-2.5 text-right align-top font-normal text-muted-foreground text-xs tabular-nums"
                >
                  {formats.hour.format(wallClock(day, hour))}
                </th>
                <HourCell
                  {...{ day, hour, past, formats, channels, mover }}
                  list={slots.get(slotKey(day.toString(), hour)) ?? []}
                />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
