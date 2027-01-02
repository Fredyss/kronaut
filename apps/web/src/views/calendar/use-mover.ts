import { getRouteApi } from '@tanstack/react-router';
import { type DragEvent, type KeyboardEvent, type RefObject, useRef, useState } from 'react';
import { keptFilter } from '../../records/posts/queries.ts';
import { type DragSource, type DropTarget, dropTarget, isSlot } from './drag.ts';
import type { Entry } from './entry/entries.ts';
import {
  canLand,
  dayDelta,
  instantOf,
  type MovablePost,
  movable,
  movedLocal,
  slotLocal,
  useMove,
} from './move.ts';
import type { CalendarView } from './search.ts';
import { dayOf, type VisibleRange } from './time.ts';
import { useCopier } from './use-copier.ts';

const route = getRouteApi('/app/');

const DRAG_TYPE = 'application/x-kronaut-post';
const STEP: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

export interface Mover {
  readonly over: string | null;
  grab(entry: Entry): DragSource['effect'] | null;
  restoreFocus(): void;
  keyDown(event: KeyboardEvent<HTMLElement>, entry: Entry): void;
  dragStart(event: DragEvent<HTMLElement>, entry: Entry): void;
  dragEnd(): void;
  target(key: string): DropTarget;
}

interface MoverProps {
  readonly workspaceId: string;
  readonly role: string;
  readonly view: CalendarView;
  readonly range: VisibleRange;
  readonly timeZone: string;
}

function moveLanding(post: MovablePost, { at, day }: Entry, key: string, timeZone: string) {
  if (isSlot(key)) return slotLocal(post, at, key, timeZone);
  const days = dayDelta(day, key);
  return canLand(post, days) ? movedLocal(post, days) : null;
}

function restoreFocus(focus: RefObject<string | null>): void {
  const id = focus.current;
  if (id === null) return;
  const chip = document.querySelector<HTMLElement>(`[data-chip~="${id}"]`);
  if (chip === null) return;
  focus.current = null;
  if (document.activeElement !== chip) chip.focus();
}

export function useMover({ workspaceId, role, view, range, timeZone }: MoverProps) {
  const navigate = route.useNavigate();
  const moves = useMove(workspaceId, role);
  const source = useRef<DragSource | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const focus = useRef<string | null>(null);
  const copier = useCopier(role, timeZone);

  const movableOf = (entry: Entry) =>
    moves.pending.has(entry.post.id) ? null : movable(role, entry);

  const move = (post: MovablePost, local: string, focusId: string | null) => {
    const target = { scheduleLocal: local, scheduleTz: post.scheduleTz };
    const back = { scheduleLocal: post.scheduleLocal, scheduleTz: post.scheduleTz };
    const day = dayOf(instantOf(target), timeZone);
    focus.current = focusId;
    void moves.send(post, target, {
      back,
      onSettled: (moved) => {
        if (focusId === null) return;
        focus.current = focusId;
        if (moved !== null && !range.days.some((d) => d.toString() === day)) {
          void navigate({
            to: '/',
            search: (prev) => ({ view, date: day, ...keptFilter(prev) }),
          });
        }
      },
    });
  };

  const sourceOf = (entry: Entry): DragSource | null => {
    const post = movableOf(entry);
    if (post === null) return copier.source(entry);
    return {
      effect: 'move',
      landing: (key) => moveLanding(post, entry, key, timeZone),
      drop: (local) => move(post, local, null),
    };
  };

  const clear = () => {
    source.current = null;
    setOver(null);
  };

  const mover: Mover = {
    over,
    grab(entry) {
      if (movableOf(entry) !== null) return 'move';
      return copier.allows(entry) ? 'copy' : null;
    },
    restoreFocus: () => restoreFocus(focus),
    keyDown(event, entry) {
      const days = STEP[event.key];
      if (days === undefined || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const post = movableOf(entry);
      if (post === null) {
        if (!copier.allows(entry)) return;
        event.preventDefault();
        copier.offerDays(entry, days);
        return;
      }
      event.preventDefault();
      const moving = entry.destinations.find((d) => d.state === 'scheduled')?.id ?? entry.id;
      if (canLand(post, days)) move(post, movedLocal(post, days), moving);
    },
    dragStart(event, entry) {
      const from = sourceOf(entry);
      if (from === null) return;
      event.dataTransfer.effectAllowed = from.effect;
      event.dataTransfer.setData(DRAG_TYPE, entry.post.id);
      source.current = from;
    },
    dragEnd: clear,
    target: (key) => dropTarget({ source, setOver, clear }, key),
  };
  return { mover, moves, copier };
}
