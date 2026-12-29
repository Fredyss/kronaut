import { useMemo } from 'react';
import { browserTimeZone } from '../../../base/locale/browser.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { useFormat, useWallFormat } from '../../../base/locale/format.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as postText } from '../../../i18n/post.ts';
import type { Post } from '../../../records/posts/queries.ts';

interface BoundSlot {
  readonly local: string;
  readonly tz: string;
}

interface Due {
  readonly at: Date;
  readonly zone: string;
  readonly shownZone: string;
}

function first(times: readonly (string | null)[]): string | null {
  return times.filter((time) => time !== null).sort()[0] ?? null;
}

function dueOf(post: Post, settled: boolean, slot: BoundSlot | null): Due | null {
  if (slot !== null) return { at: new Date(`${slot.local}Z`), zone: 'UTC', shownZone: slot.tz };
  const published = settled ? first(post.destinations.map((d) => d.publishedAt)) : null;
  const at = published ?? first(post.destinations.map((d) => d.scheduledAt));
  if (at === null || (published === null && post.scheduleMode === 'asap')) return null;
  const zone = post.scheduleTz ?? browserTimeZone();
  return { at: new Date(at), zone, shownZone: zone };
}

function useLine(post: Post, settled: boolean, slot: BoundSlot | null): string {
  const format = useFormat(post.scheduleTz);
  const wall = useWallFormat();
  if (slot !== null) return m.approval_bound({ when: wall(slot.local), tz: slot.tz });
  const published = settled ? first(post.destinations.map((d) => d.publishedAt)) : null;
  if (published !== null) return postText.post_published_at({ when: format(published) });
  if (post.scheduleMode === 'asap') return postText.post_schedule_asap();
  const at = first(post.destinations.map((d) => d.scheduledAt));
  if (at === null) return postText.post_schedule_none();
  return post.scheduleTz === null
    ? postText.post_schedule_at({ when: format(at) })
    : postText.post_schedule_at_tz({ when: format(at), tz: post.scheduleTz });
}

function useBig(zone: string) {
  const { locale } = useLocale();
  return useMemo(() => {
    const date = { weekday: 'short', day: 'numeric', month: 'short', timeZone: zone } as const;
    const near = new Intl.DateTimeFormat(locale, date);
    const far = new Intl.DateTimeFormat(locale, { ...date, year: 'numeric' });
    const time = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: zone,
    });
    const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: zone });
    return (at: Date) => {
      const thisYear = year.format(at) === year.format(new Date());
      return { day: (thisYear ? near : far).format(at), time: time.format(at) };
    };
  }, [locale, zone]);
}

const BIG = 'text-balance font-semibold text-[2.125rem] leading-[1.08] tracking-[-0.035em]';

interface WhenProps {
  readonly post: Post;
  readonly settled: boolean;
  readonly slot: BoundSlot | null;
}

export function When({ post, settled, slot }: WhenProps) {
  const due = dueOf(post, settled, slot);
  const line = useLine(post, settled, slot);
  const big = useBig(due?.zone ?? 'UTC');
  if (due === null) return <p className={BIG}>{line}</p>;
  const { day, time } = big(due.at);
  return (
    <div>
      <p className="sr-only">{line}</p>
      <p aria-hidden="true" className={BIG}>
        {day}
        <br />
        <span className="tabular-nums">{time}</span>
      </p>
      <p aria-hidden="true" className="mt-1.5 text-muted-foreground text-sm">
        {due.shownZone}
      </p>
    </div>
  );
}
