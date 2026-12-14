import { Link } from '@tanstack/react-router';
import type { Formats } from '../../base/locale/formats.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { editableBy } from '../../records/posts/post-editable.ts';
import type { PostSummary } from '../../records/posts/queries.ts';
import { postText } from './entries.ts';
import { PostCheck, useSelectable } from './selection.tsx';

type Summary = PostSummary;

const LINK = 'min-w-0 max-w-full truncate text-sm underline-offset-4 hover:underline';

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
    <section className="flex flex-col gap-2">
      <h2 className="font-medium text-lg">{calendarText.calendar_drafts()}</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{calendarText.calendar_drafts_empty()}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((post) => (
            <li key={post.id} className="flex flex-wrap items-baseline gap-x-3">
              {selectable ? <PostCheck post={post} text={post.title ?? postText(post)} /> : null}
              <DraftLink post={post} role={role} />
              <span className="text-muted-foreground text-xs">
                {calendarText.calendar_draft_updated({
                  when: formats.stamp.format(new Date(post.updatedAt)),
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
