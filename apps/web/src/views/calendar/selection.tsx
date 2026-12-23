import { Button } from '@kronaut/ui';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { LINK_POSTS_MAX } from '../../actions/review-links/share-form.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import type { PostSummary } from '../../records/posts/queries.ts';
import { EntryActionsContext } from './entry/menu.tsx';

interface Selection {
  readonly ids: ReadonlySet<string>;
  toggle(id: string, on: boolean): void;
  clear(): void;
  keepOnly(listed: readonly string[]): void;
}

const SelectionContext = createContext<Selection | null>(null);

export function SelectionProvider({ children }: { readonly children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set());
  const selection = useMemo<Selection>(
    () => ({
      ids,
      toggle: (id, on) =>
        setIds((current) => {
          const next = new Set(current);
          if (on) next.add(id);
          else next.delete(id);
          return next;
        }),
      clear: () => setIds(new Set()),
      keepOnly: (listed) =>
        setIds((current) => {
          const next = new Set(listed.filter((id) => current.has(id)));
          return next.size === current.size ? current : next;
        }),
    }),
    [ids],
  );
  return (
    <SelectionContext.Provider value={selection}>
      {children}
      <SelectionBar selection={selection} />
    </SelectionContext.Provider>
  );
}

export function PruneSelection({ listed }: { readonly listed: readonly string[] }) {
  const selection = useContext(SelectionContext);
  const keepOnly = selection?.keepOnly;
  useEffect(() => keepOnly?.(listed), [keepOnly, listed]);
  return null;
}

export function useSelectable(): boolean {
  return useContext(SelectionContext) !== null;
}

export function PostCheck({ post, text }: { readonly post: PostSummary; readonly text: string }) {
  const selection = useContext(SelectionContext);
  if (selection === null || post.destinations.length === 0) {
    return <span aria-hidden="true" className="size-4 shrink-0" />;
  }
  return (
    <input
      type="checkbox"
      className="size-4 shrink-0"
      aria-label={calendarText.calendar_select_post({ text })}
      checked={selection.ids.has(post.id)}
      onChange={(event) => selection.toggle(post.id, event.currentTarget.checked)}
    />
  );
}

function SelectionBar({ selection }: { readonly selection: Selection }) {
  const actions = useContext(EntryActionsContext);
  const count = selection.ids.size;
  if (count === 0 || actions === null) return null;
  const tooMany = count > LINK_POSTS_MAX;
  return (
    <section
      aria-label={calendarText.calendar_selected({ count })}
      className="sticky bottom-4 z-30 flex flex-wrap items-center gap-3 self-center rounded-md border bg-popover px-4 py-2 text-sm shadow-lg"
    >
      <span>{calendarText.calendar_selected({ count })}</span>
      {tooMany ? (
        <span className="text-destructive">
          {calendarText.calendar_select_max({ max: LINK_POSTS_MAX })}
        </span>
      ) : null}
      <Button
        type="button"
        size="sm"
        disabled={tooMany}
        onClick={() => actions.share([...selection.ids], selection.clear)}
      >
        {calendarText.calendar_share_action()}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={selection.clear}>
        {calendarText.calendar_select_clear()}
      </Button>
    </section>
  );
}
