import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { Temporal } from 'temporal-polyfill';
import type { Formats } from '../../base/locale/formats.ts';
import { keptFilter } from '../../records/posts/queries.ts';

interface DayNumberProps {
  readonly day: Temporal.PlainDate;
  readonly formats: Formats;
  readonly now: string;
  readonly className: string;
}

export function DayNumber({ day, formats, now, className }: DayNumberProps) {
  const key = day.toString();
  return (
    <span
      className={cn(
        'font-semibold tabular-nums tracking-tight',
        key === now && 'rounded-full bg-primary text-primary-foreground',
        key < now && 'text-muted-foreground',
        className,
      )}
    >
      {day.toLocaleString(formats.locale, { day: 'numeric' })}
    </span>
  );
}

export function DayHeading({ day, formats, now }: Omit<DayNumberProps, 'className'>) {
  const { locale } = formats;
  return (
    <h2 className="flex px-1 pb-1.5">
      <Link
        to="/"
        search={(prev) => ({ view: 'day', date: day.toString(), ...keptFilter(prev) })}
        aria-label={day.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
        className="flex items-baseline gap-1.75 rounded-sm text-muted-foreground text-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-4"
      >
        <DayNumber
          day={day}
          formats={formats}
          now={now}
          className={cn(
            'text-[1.3125rem] leading-7',
            day.toString() === now ? 'px-2' : 'text-foreground',
          )}
        />
        <span>{day.toLocaleString(locale, { weekday: 'short' })}</span>
      </Link>
    </h2>
  );
}
