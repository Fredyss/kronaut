import { isPostId, type SlotSearch, slotSearch } from '../../composer/compose/search.ts';
import { brandParam } from '../../records/brands/search.ts';
import { groupParam } from '../../records/groups/search.ts';

const CALENDAR_VIEWS = ['day', 'week', 'month', 'list'] as const;

export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export interface CalendarSearch extends SlotSearch {
  readonly view?: CalendarView;
  readonly date?: string;
  readonly compose?: string;
  readonly tag?: string;
  readonly brand?: string;
  readonly group?: string;
}

const PLAIN_DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TAG_ID = /^tag_[0-9a-hjkmnp-tv-z]{26}$/;

function isView(value: unknown): value is CalendarView {
  return CALENDAR_VIEWS.some((view) => view === value);
}

export function calendarSearch(search: Record<string, unknown>): CalendarSearch {
  const { view, date, tag } = search;
  const brand = brandParam(search.brand);
  const group = groupParam(search.group);
  return {
    ...(isView(view) ? { view } : {}),
    ...(typeof date === 'string' && PLAIN_DATE.test(date) ? { date } : {}),
    ...(search.compose === 'new' ? { compose: 'new', ...slotSearch(search) } : {}),
    ...(isPostId(search.compose) ? { compose: search.compose, ...slotSearch(search) } : {}),
    ...(typeof tag === 'string' && TAG_ID.test(tag) ? { tag } : {}),
    ...(brand === undefined ? {} : { brand }),
    ...(group === undefined ? {} : { group }),
  };
}
