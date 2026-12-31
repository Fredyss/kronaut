import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { m } from '../../../base/locale/i18n.ts';
import type { SlotSearch } from '../../../composer/compose/search.ts';
import { m as calendarText } from '../../../i18n/calendar.ts';
import { ANALYTICS_ROLES } from '../../../records/analytics/roles.ts';
import { gone } from '../../../records/media/original.ts';
import { NetworkLink } from '../../../records/posts/network-link.tsx';
import {
  canDelete,
  canDuplicate,
  canShareForReview,
  editableBy,
} from '../../../records/posts/permissions.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { MoreIcon } from '../icons.tsx';

export type EntryDialog = 'preview' | 'delete';

export interface EntryActions {
  readonly role: string;
  show(dialog: EntryDialog, post: PostSummary): void;
  duplicate(post: PostSummary, slot?: SlotSearch): void;
  edit(post: PostSummary): void;
  share(postIds: readonly string[], onShared?: () => void): void;
}

export const EntryActionsContext = createContext<EntryActions | null>(null);

const ITEM =
  'flex w-full rounded-sm px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent';

function moveFocus(event: KeyboardEvent<HTMLDivElement>): void {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  const next: Record<string, number> = {
    ArrowDown: at >= last ? 0 : at + 1,
    ArrowUp: at <= 0 ? last : at - 1,
    Home: 0,
    End: last,
  };
  const index = next[event.key];
  if (index === undefined) return;
  event.preventDefault();
  items[index]?.focus();
}

interface PopupProps {
  readonly id: string;
  readonly anchor: HTMLElement;
  readonly label: string;
  readonly children: ReactNode;
  onClose(refocus: boolean): void;
}

const GAP = 4;
const MARGIN = 8;

interface Place {
  readonly top: number;
  readonly maxHeight?: number;
}

// The menu never covers its button: a second click of a double-click would land on an item.
function placeMenu(button: DOMRect, height: number): Place {
  const below = window.innerHeight - button.bottom - GAP - MARGIN;
  const above = button.top - GAP - MARGIN;
  const up = height > below && above > below;
  const room = up ? above : below;
  const top = up ? button.top - GAP - Math.min(height, room) : button.bottom + GAP;
  return { top, maxHeight: room };
}

function moved(from: DOMRect, to: DOMRect): boolean {
  return Math.abs(to.top - from.top) >= 1 || Math.abs(to.left - from.left) >= 1;
}

// Content that loads above can move the button without a scroll event, so its place is read in
// every frame. A person's scroll fires its event before the frame and still closes the menu.
function useButtonRect(anchor: HTMLElement) {
  const [rect, setRect] = useState(() => anchor.getBoundingClientRect());
  const latest = useRef(rect);
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const now = anchor.getBoundingClientRect();
      if (moved(latest.current, now)) {
        latest.current = now;
        setRect(now);
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [anchor]);
  return { rect, latest };
}

function naturalHeight(menu: HTMLElement | null): number {
  return menu === null ? 0 : menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
}

function Popup({ id, anchor, label, children, onClose }: PopupProps) {
  const menu = useRef<HTMLDivElement>(null);
  const closing = useRef(onClose);
  closing.current = onClose;
  const { rect, latest } = useButtonRect(anchor);
  const [place, setPlace] = useState<Place>({ top: rect.bottom + GAP });
  useLayoutEffect(() => {
    setPlace(placeMenu(rect, naturalHeight(menu.current)));
  }, [rect]);
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !anchor.contains(target)) closing.current(false);
    };
    const leave = () => closing.current(false);
    // The browser also scrolls to make up for content that loads above; the button then stays put.
    const scrolled = (event: Event) => {
      if (menu.current?.contains(event.target as Node)) return;
      if (moved(latest.current, anchor.getBoundingClientRect())) leave();
    };
    document.addEventListener('pointerdown', away);
    window.addEventListener('resize', leave);
    window.addEventListener('scroll', scrolled, true);
    return () => {
      document.removeEventListener('pointerdown', away);
      window.removeEventListener('resize', leave);
      window.removeEventListener('scroll', scrolled, true);
    };
  }, [anchor, latest]);
  return createPortal(
    <div
      ref={menu}
      id={id}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      style={{ ...place, right: Math.max(window.innerWidth - rect.right, MARGIN) }}
      className="fixed z-50 flex min-w-40 flex-col overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Tab') {
          event.preventDefault();
          onClose(true);
          return;
        }
        moveFocus(event);
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

function published(post: PostSummary): boolean {
  return post.destinations.some((destination) => destination.publishedAt !== null);
}

interface MenuItemsProps {
  readonly post: PostSummary;
  readonly actions: EntryActions;
  pick(run: () => void): () => void;
}

function MenuItems({ post, actions, pick }: MenuItemsProps) {
  const linked = gone(post.thumbnail?.original) !== null;
  return (
    <>
      <Link to="/posts/$postId" params={{ postId: post.id }} role="menuitem" className={ITEM}>
        {calendarText.calendar_entry_open()}
      </Link>
      {(linked ? post.destinations : []).map((destination) => (
        <NetworkLink
          key={destination.id}
          provider={destination.provider}
          url={destination.remoteUrl}
          role="menuitem"
          className={ITEM}
          onClick={pick(() => undefined)}
        />
      ))}
      {ANALYTICS_ROLES.has(actions.role) && published(post) ? (
        <Link
          to="/posts/$postId"
          params={{ postId: post.id }}
          hash="analytics"
          role="menuitem"
          className={ITEM}
        >
          {m.post_action_stats()}
        </Link>
      ) : null}
      {editableBy(actions.role, post) ? (
        <button
          type="button"
          role="menuitem"
          className={ITEM}
          onClick={pick(() => actions.edit(post))}
        >
          {m.post_action_edit()}
        </button>
      ) : null}
      {canDuplicate(actions.role) ? (
        <button
          type="button"
          role="menuitem"
          className={ITEM}
          onClick={pick(() => actions.duplicate(post))}
        >
          {m.post_action_duplicate()}
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        className={ITEM}
        onClick={pick(() => actions.show('preview', post))}
      >
        {calendarText.calendar_entry_preview()}
      </button>
      {canShareForReview(actions.role) && post.destinations.length > 0 ? (
        <button
          type="button"
          role="menuitem"
          className={ITEM}
          onClick={pick(() => actions.share([post.id]))}
        >
          {calendarText.calendar_share_action()}
        </button>
      ) : null}
      {canDelete(actions.role, post.destinations) ? (
        <button
          type="button"
          role="menuitem"
          className={`${ITEM} text-destructive`}
          onClick={pick(() => actions.show('delete', post))}
        >
          {m.post_action_delete()}
        </button>
      ) : null}
    </>
  );
}

interface EntryMenuProps {
  readonly post: PostSummary;
  readonly text: string;
  readonly className: string;
}

export function EntryMenu({ post, text, className }: EntryMenuProps) {
  const actions = useContext(EntryActionsContext);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  if (actions === null) return null;
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  const pick = (run: () => void) => () => {
    close(true);
    run();
  };
  const label = calendarText.calendar_entry_options({ text });
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((was) => !was)}
        className={cn(
          'absolute z-20 flex size-7 items-center justify-center rounded-full bg-background/80 text-foreground opacity-0 backdrop-blur-sm transition-opacity hover:bg-background focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring group-hover/entry:opacity-100 group-focus-within/entry:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:opacity-100',
          className,
        )}
      >
        <MoreIcon />
      </button>
      {open && button.current !== null ? (
        <Popup id={menuId} anchor={button.current} label={label} onClose={close}>
          <MenuItems post={post} actions={actions} pick={pick} />
        </Popup>
      ) : null}
    </>
  );
}
