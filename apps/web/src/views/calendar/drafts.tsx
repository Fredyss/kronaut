import { Link } from '@tanstack/react-router';
import type { Formats } from '../../base/locale/formats.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { editableBy } from '../../records/posts/permissions.ts';
import type { PostSummary } from '../../records/posts/queries.ts';
import { postText } from './entry/entries.ts';
import { GoneNote, Photo, StateDot, WAITING_TEXT } from './entry/parts.tsx';
import { askLabel } from './entry/state.ts';
import { PostCheck, useSelectable } from './selection.tsx';

type Summary = PostSummary;

const LINK =
  'min-w-0 max-w-full truncate rounded-sm text-sm underline-offset-4 after:absolute after:inset-0 after:rounded-[0.875rem] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-foreground focus-visible:after:-outline-offset-2';

function DraftLink({ post, role }: { readonly post: Summary; readonly role: string }) {
  const text = post.title ?? postText(post);
  if (!editableBy(role, post)) {
    return (
      <Link to="/posts/$postId" params={{ postId: post.id }} className={LINK}>
        {text}
      </Link>
    );
  }
  return (
    <Link
      to="/"
      search={(prev) => ({ ...prev, compose: post.id })}
      state={{ composeHere: true }}
      resetScroll={false}
      className={LINK}
    >
      {text}
    </Link>
  );
}

export function Drafts({
  items,
  formats,
  role,
}: {
  readonly items: readonly Summary[];
  readonly formats: Formats;
  readonly role: string;
}) {
  const selectable = useSelectable();
  return (
    <section className="grid gap-3 border-t px-4 py-4 md:grid-cols-[11rem_minmax(0,1fr)] md:px-6">
      <h2 className="font-semibold text-[1.3125rem] leading-7 tracking-tight">
        {calendarText.calendar_drafts()}
      </h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm leading-7">
          {calendarText.calendar_drafts_empty()}
        </p>
      ) : (
        <ul className="flex min-w-0 max-w-3xl flex-col gap-1.5">
          {items.map((post) => (
            <li key={post.id} className="flex items-center gap-3">
              {selectable ? <PostCheck post={post} text={post.title ?? postText(post)} /> : null}
              <DraftRow post={post} role={role} formats={formats} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DraftRow({
  post,
  role,
  formats,
}: {
  readonly post: Summary;
  readonly role: string;
  readonly formats: Formats;
}) {
  return (
    <div className="relative flex min-h-14 min-w-0 flex-1 items-stretch overflow-hidden rounded-[0.875rem] bg-secondary transition-colors hover:bg-accent">
      <Photo plain thumbnail={post.thumbnail} locale={formats.locale} className="w-14 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <DraftLink post={post} role={role} />
        <span className="flex flex-wrap items-center gap-x-1.75 text-muted-foreground text-xs">
          {post.approvalRequest == null ? null : (
            <>
              <StateDot tone="waiting" />
              <span className={`font-medium ${WAITING_TEXT}`}>
                {askLabel(post.approvalRequest)}
              </span>
            </>
          )}
          {calendarText.calendar_draft_updated({
            when: formats.stamp.format(new Date(post.updatedAt)),
          })}
          <GoneNote post={post} />
        </span>
      </span>
    </div>
  );
}
