import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { Formats } from '../../../base/locale/formats.ts';
import { m as calendarText } from '../../../i18n/calendar.ts';
import type { Mover } from '../use-mover.ts';
import { type Entry, postText } from './entries.ts';
import { entryLabel } from './label.ts';
import { EntryMenu } from './menu.tsx';
import { type Channels, type DestinationState, destinationStates } from './state.ts';

export const HINT_ID = { move: 'calendar-move-hint', copy: 'calendar-copy-hint' } as const;

export interface EntryProps {
  readonly entry: Entry;
  readonly formats: Formats;
  readonly channels: Channels;
  readonly mover: Mover;
  readonly draggable: boolean;
}

interface FrameProps extends EntryProps {
  readonly className: string;
  readonly menuClassName: string;
  children(states: readonly DestinationState[]): ReactNode;
}

function ownTime({ post, at }: Entry, formats: Formats): string | undefined {
  const tz = post.scheduleTz;
  if (tz === null || tz === formats.timeZone) return undefined;
  return calendarText.calendar_own_time({ when: formats.stampIn(tz).format(new Date(at)), tz });
}

export function EntryFrame(props: FrameProps) {
  const { entry, formats, channels, mover, className, menuClassName, children } = props;
  const { post, at } = entry;
  const states = destinationStates(entry, channels);
  const text = postText(post);
  const grab = mover.grab(entry);
  const draggable = grab !== null && props.draggable;
  const time = formats.time.format(new Date(at));
  return (
    <div className="group/entry relative z-10 min-w-0">
      <Link
        to="/posts/$postId"
        params={{ postId: post.id }}
        aria-label={entryLabel({ entry, states, channels, time, text, locale: formats.locale })}
        aria-describedby={grab === null ? undefined : HINT_ID[grab]}
        title={ownTime(entry, formats)}
        data-chip={entry.destinations.map((destination) => destination.id).join(' ')}
        draggable={draggable ? true : undefined}
        onKeyDown={(event) => mover.keyDown(event, entry)}
        onDragStart={(event) => {
          if (draggable) mover.dragStart(event, entry);
        }}
        onDragEnd={mover.dragEnd}
        className={cn(
          'min-w-0 overflow-hidden bg-secondary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-2',
          className,
        )}
      >
        {children(states)}
      </Link>
      <EntryMenu post={post} text={text} className={menuClassName} />
    </div>
  );
}
