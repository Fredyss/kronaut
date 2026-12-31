import { cn } from '@kronaut/ui';
import { useState } from 'react';
import type { Formats } from '../../../base/locale/formats.ts';
import { m } from '../../../base/locale/i18n.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { TagDots } from '../../../content/tags/picker.tsx';
import { m as calendarText } from '../../../i18n/calendar.ts';
import { gone } from '../../../records/media/original.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { CloseIcon, CustomizedIcon, ImageGoneIcon, VideoGoneIcon } from '../icons.tsx';
import type { Entry } from './entries.ts';
import { closeNote, customizedNote, goneNoteOf } from './label.ts';
import type { Channels, DestinationState, EntryState, Tone } from './state.ts';

// The month view has room for the mark alone, so each tone has a shape as well as a colour.
const MARK: Record<Tone, string> = {
  failed: 'size-2.5 bg-destructive [clip-path:polygon(50%_4%,100%_96%,0_96%)]',
  waiting: 'mx-px size-2 rotate-45 rounded-[1px] bg-waiting',
  approved: 'size-1.75 rounded-full bg-approved',
  quiet: 'size-2 rounded-full border-2 border-muted-foreground',
};

export const WAITING_TEXT = 'text-[color-mix(in_oklab,var(--waiting)_70%,var(--foreground))]';

const FAILED_TEXT = 'text-[color-mix(in_oklab,var(--destructive)_80%,var(--foreground))]';

const WORD: Record<Tone, string> = {
  failed: FAILED_TEXT,
  waiting: WAITING_TEXT,
  approved: 'text-muted-foreground',
  quiet: 'text-muted-foreground',
};

export function StateDot({ tone }: { readonly tone: Tone }) {
  return <span aria-hidden="true" className={cn('shrink-0', MARK[tone])} />;
}

export function StateWord({ state }: { readonly state: EntryState }) {
  return <span className={cn('font-medium text-xs', WORD[state.tone])}>{state.word}</span>;
}

const clocks = new WeakMap<Formats, Intl.DateTimeFormat>();

export function clock(formats: Formats, at: string): string {
  let format = clocks.get(formats);
  if (format === undefined) {
    const { locale, timeZone } = formats;
    format = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone });
    clocks.set(formats, format);
  }
  return format.format(new Date(at));
}

function clipLength(durationMs: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    minute: 'numeric',
    second: '2-digit',
    timeZone: 'UTC',
  }).format(durationMs);
}

type Thumbnail = NonNullable<PostSummary['thumbnail']>;

function Play({ durationMs, locale }: { durationMs: number | null; locale: string }) {
  return (
    <span
      aria-hidden="true"
      className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-sm bg-black/55 px-1.5 py-1 font-semibold text-white text-xs leading-none tabular-nums"
    >
      <svg viewBox="0 0 10 12" fill="currentColor" className="w-2" aria-hidden="true">
        <path d="M0 0v12l10-6z" />
      </svg>
      {durationMs === null ? null : clipLength(durationMs, locale)}
    </span>
  );
}

interface PhotoProps {
  readonly thumbnail: Thumbnail | null | undefined;
  readonly locale: string;
  readonly className: string;
  readonly plain?: boolean;
}

export function Photo({ thumbnail, locale, className, plain = false }: PhotoProps) {
  const [broken, setBroken] = useState<string | null>(null);
  if (thumbnail?.url == null || thumbnail.url === broken) return null;
  const { url, kind, durationMs, original } = thumbnail;
  const plays = kind === 'video' && gone(original) === null;
  return (
    <span className={cn('relative block overflow-hidden bg-muted', className)}>
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setBroken(url)}
        className="absolute inset-0 size-full object-cover"
      />
      {plays && !plain ? <Play durationMs={durationMs} locale={locale} /> : null}
    </span>
  );
}

interface NetworksProps {
  readonly states: readonly DestinationState[];
  readonly max?: number;
}

export function Networks({ states, max = states.length }: NetworksProps) {
  const shown = states.length > max ? states.slice(0, max - 1) : states;
  const rest = states.length - shown.length;
  return (
    <>
      {shown.map(({ destination, state }) => (
        <span
          key={destination.id}
          title={`${providerUi(destination.provider).name()}: ${state.label}`}
          className={cn('flex', state.tone === 'failed' && FAILED_TEXT)}
        >
          <ProviderIcon provider={destination.provider} className="size-3.5" />
        </span>
      ))}
      {rest === 0 ? null : (
        <span className="font-medium text-xs">
          {calendarText.calendar_more_channels({ count: rest })}
        </span>
      )}
    </>
  );
}

interface GoneNoteProps {
  readonly post: Entry['post'];
  readonly plain?: boolean;
}

export function GoneNote({ post, plain = false }: GoneNoteProps) {
  const missing = goneNoteOf({ post });
  if (missing === null) return null;
  return (
    <span title={missing} className="flex items-center gap-1 text-xs">
      {post.thumbnail?.kind === 'image' ? <ImageGoneIcon /> : <VideoGoneIcon />}
      {plain ? null : missing}
    </span>
  );
}

interface NotesProps {
  readonly entry: Entry;
  readonly channels: Channels;
  readonly locale: string;
  readonly plain?: boolean;
}

export function Notes({ entry, channels, locale, plain = false }: NotesProps) {
  const customized = customizedNote(entry, channels, locale);
  const close = closeNote(entry, channels, locale);
  return (
    <>
      {close === null ? null : (
        <span title={close} className={cn('flex items-center gap-1 text-xs', WAITING_TEXT)}>
          <CloseIcon />
          {plain ? null : calendarText.calendar_close()}
        </span>
      )}
      {customized === null ? null : (
        <span title={customized} className="flex items-center gap-1 text-xs">
          <CustomizedIcon />
          {plain ? null : calendarText.calendar_customized()}
        </span>
      )}
      <GoneNote post={entry.post} plain={plain} />
    </>
  );
}

export function Extras({ post }: { readonly post: Entry['post'] }) {
  const pictured = post.mediaCount === 1 && post.thumbnail?.url != null;
  return (
    <>
      <TagDots tags={post.tags} />
      {post.mediaCount === 0 || pictured ? null : (
        <span className="text-xs">{m.post_images({ count: post.mediaCount })}</span>
      )}
    </>
  );
}
