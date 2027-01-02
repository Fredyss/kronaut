import { buttonVariants, cn, Segmented } from '@kronaut/ui';
import { getRouteApi, Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { Temporal } from 'temporal-polyfill';
import { ImportButton } from '../../actions/post-import/import-button.tsx';
import type { Formats } from '../../base/locale/formats.ts';
import { m } from '../../base/locale/i18n.ts';
import { preloadEditor } from '../../composer/compose/load.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { keptFilter, type PostFilter } from '../../records/posts/queries.ts';
import { ChevronLeft, ChevronRight } from './icons.tsx';
import type { CalendarView } from './search.ts';
import { Filters } from './tag-filter.tsx';
import { boundary, shift, type VisibleRange } from './time.ts';

const route = getRouteApi('/app/');

const VIEWS = ['day', 'week', 'month', 'list'] as const;

function viewLabel(view: CalendarView): string {
  switch (view) {
    case 'day':
      return m.calendar_view_day();
    case 'week':
      return calendarText.calendar_view_week();
    case 'month':
      return calendarText.calendar_view_month();
    case 'list':
      return calendarText.calendar_view_list();
  }
}

function rangeParts(
  view: CalendarView,
  current: Temporal.PlainDate,
  range: VisibleRange,
  formats: Formats,
): Intl.DateTimeFormatPart[] {
  const at = (day: Temporal.PlainDate) =>
    new Date(boundary(day, formats.timeZone).epochMilliseconds);
  const options = { year: 'numeric', month: 'long', timeZone: formats.timeZone } as const;
  if (view === 'month') {
    const first = current.with({ day: 1 });
    const format = new Intl.DateTimeFormat(formats.locale, options);
    return format.formatRangeToParts(at(first), at(first.add({ months: 1 }).subtract({ days: 1 })));
  }
  if (view === 'day') {
    return new Intl.DateTimeFormat(formats.locale, {
      ...options,
      weekday: 'short',
      day: 'numeric',
    }).formatToParts(at(current));
  }
  const format = new Intl.DateTimeFormat(formats.locale, { ...options, day: 'numeric' });
  const first = range.days[0] ?? current;
  return format.formatRangeToParts(at(first), at(range.days.at(-1) ?? first));
}

function stepLabels(view: CalendarView): readonly [string, string] {
  if (view === 'day')
    return [calendarText.calendar_previous_day(), calendarText.calendar_next_day()];
  if (view === 'month')
    return [calendarText.calendar_previous_month(), calendarText.calendar_next_month()];
  return [calendarText.calendar_previous_week(), calendarText.calendar_next_week()];
}

const ICON_BUTTON = buttonVariants({ variant: 'ghost', size: 'icon', className: 'size-9' });

const TOOLS = 'flex flex-wrap items-center justify-end gap-2.5 max-md:contents';

interface ToolbarProps {
  readonly view: CalendarView;
  readonly current: Temporal.PlainDate;
  readonly range: VisibleRange;
  readonly formats: Formats;
  readonly workspaceId: string | undefined;
  readonly role: string | undefined;
  readonly filter: PostFilter;
  readonly children: ReactNode;
}

function RangeTitle({ view, current, range, formats }: Omit<ToolbarProps, 'filter' | 'children'>) {
  const parts = rangeParts(view, current, range, formats);
  return (
    <p className="min-w-0 max-md:-order-3 max-md:grow max-md:basis-0">
      <span className="block font-semibold text-[1.1875rem] leading-7 tracking-[-0.022em] md:text-[1.375rem]">
        {parts.map(({ type, value }, index) => (
          <span
            key={index}
            className={
              type === 'year' || parts[index + 1]?.type === 'year'
                ? 'font-normal text-muted-foreground'
                : undefined
            }
          >
            {value}
          </span>
        ))}
      </span>
      <span className="block text-muted-foreground text-xs">
        {calendarText.calendar_time_zone({ tz: formats.timeZone })}
      </span>
    </p>
  );
}

function RangeSteps({ view, current, filter }: Pick<ToolbarProps, 'view' | 'current' | 'filter'>) {
  const kept = keptFilter(filter);
  const [previous, next] = stepLabels(view);
  return (
    <nav aria-label={calendarText.calendar_navigation()} className="flex items-center gap-0.5">
      <Link
        to="/"
        search={{ view, date: shift(view, current, -1).toString(), ...kept }}
        aria-label={previous}
        title={previous}
        className={ICON_BUTTON}
      >
        <ChevronLeft />
      </Link>
      <Link
        to="/"
        search={{ view, ...kept }}
        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
      >
        {calendarText.calendar_today()}
      </Link>
      <Link
        to="/"
        search={{ view, date: shift(view, current, 1).toString(), ...kept }}
        aria-label={next}
        title={next}
        className={ICON_BUTTON}
      >
        <ChevronRight />
      </Link>
    </nav>
  );
}

export function CalendarToolbar({ children, ...props }: ToolbarProps) {
  const { view, current, workspaceId, role, filter } = props;
  const navigate = route.useNavigate();
  const pick = (next: CalendarView) =>
    void navigate({
      to: '/',
      search: { view: next, date: current.toString(), ...keptFilter(filter) },
    });
  return (
    <header className="flex flex-wrap items-center gap-2.5 px-4 py-4 md:px-6">
      <h1 className="sr-only">{m.calendar_title()}</h1>
      <RangeTitle {...props} />
      <RangeSteps view={view} current={current} filter={filter} />
      <div className={cn(TOOLS, 'min-w-0 grow md:max-lg:basis-full lg:flex-1')}>
        <div className={cn(TOOLS, 'min-w-0')}>
          {children}
          {workspaceId === undefined ? null : <Filters workspaceId={workspaceId} filter={filter} />}
          {workspaceId === undefined || role === undefined ? null : (
            <ImportButton workspaceId={workspaceId} role={role} />
          )}
        </div>
        <div className={TOOLS}>
          <Segmented
            label={calendarText.calendar_views()}
            onPick={pick}
            segments={VIEWS.map((option) => ({
              value: option,
              label: viewLabel(option),
              pressed: option === view,
            }))}
          />
          <Link
            to="/"
            search={(prev) => ({ ...prev, compose: 'new' })}
            state={{ composeHere: true }}
            resetScroll={false}
            onMouseEnter={preloadEditor}
            onFocus={preloadEditor}
            className={buttonVariants({ className: 'max-md:-order-2' })}
          >
            {calendarText.calendar_create_post()}
          </Link>
        </div>
      </div>
    </header>
  );
}
