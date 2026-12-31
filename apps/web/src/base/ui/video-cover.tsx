import { cn } from '@kronaut/ui';
import { useState } from 'react';
import { m } from '../locale/i18n.ts';

interface Ratio {
  readonly width: number;
  readonly height: number;
}

export interface VideoCoverUse {
  // Unknown while the channel isn't read, or can't be.
  readonly setBy: 'kronaut' | 'person' | 'nobody' | 'unknown';
  readonly shows: readonly Ratio[];
}

interface CoverRules {
  readonly video: {
    readonly cover: {
      readonly shows: readonly Ratio[];
      readonly tall: { readonly maxDurationMs: number; readonly shows: readonly Ratio[] } | null;
    } | null;
  } | null;
}

interface VideoShape {
  readonly width: number | null;
  readonly height: number | null;
  readonly durationMs: number | null;
}

function isTall({ width, height, durationMs }: VideoShape, longest: number): boolean {
  if (width === null || height === null || durationMs === null) return false;
  return width <= height && durationMs <= longest;
}

export function videoCoverUse(
  postType: CoverRules | undefined,
  byHand: boolean,
  video: VideoShape | undefined,
): VideoCoverUse {
  const rules = postType?.video?.cover ?? null;
  const tall = rules?.tall ?? null;
  const isShort = tall !== null && video !== undefined && isTall(video, tall.maxDurationMs);
  const shows = isShort ? tall.shows : (rules?.shows ?? []);
  if (byHand) return { setBy: 'person', shows };
  if (postType === undefined) return { setBy: 'unknown', shows };
  return { setBy: rules === null ? 'nobody' : 'kronaut', shows };
}

export type VideoCoverPicture =
  | { readonly kind: 'image'; readonly url: string | null }
  | { readonly kind: 'moment'; readonly atMs: number; readonly source: string };

interface PictureProps {
  readonly picture: VideoCoverPicture;
  readonly label: string;
  readonly className: string;
}

export function VideoCoverImage({ picture, label, className }: PictureProps) {
  const isMoment = picture.kind === 'moment';
  const src = isMoment ? `${picture.source}#t=${picture.atMs / 1000}` : picture.url;
  // A signed address stops working after an hour.
  const [gone, setGone] = useState<string | null>(null);
  const onError = () => setGone(src);
  if (src === null || src === gone) {
    return (
      <p className={cn('grid place-items-center p-1 text-center text-muted-foreground', className)}>
        {m.cover_unavailable()}
      </p>
    );
  }
  if (isMoment) {
    return (
      <video
        key={src}
        src={src}
        muted
        playsInline
        aria-label={label}
        onError={onError}
        className={className}
      >
        <track kind="captions" />
      </video>
    );
  }
  return (
    <img
      src={src}
      alt={label}
      referrerPolicy="no-referrer"
      onError={onError}
      className={className}
    />
  );
}

function noteFor({ setBy, shows }: VideoCoverUse, network: string | null): string | null {
  if (network === null) return null;
  if (setBy === 'nobody') return m.cover_unused({ network });
  if (setBy === 'person') return m.cover_by_hand({ network });
  return shows.length === 0 ? null : m.cover_parts({ network });
}

interface CoverProps {
  readonly picture: VideoCoverPicture;
  readonly use: VideoCoverUse;
  readonly network: string | null;
}

export function VideoCover({ picture, use, network }: CoverProps) {
  const note = noteFor(use, network);
  const label = m.cover_title();
  const look = 'h-36 bg-muted text-xs';
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-[13px] text-muted-foreground">
        <span className="font-medium">{label}</span>
        {note === null ? null : <span className="block">{note}</span>}
      </figcaption>
      <div className="flex flex-wrap gap-2">
        {use.shows.length === 0 ? (
          <VideoCoverImage
            picture={picture}
            label={label}
            className={cn(look, 'max-w-full rounded-md object-contain')}
          />
        ) : null}
        {use.shows.map(({ width, height }) => (
          <div
            key={`${width}:${height}`}
            style={{ aspectRatio: `${width} / ${height}` }}
            className="h-36 overflow-hidden rounded-md"
          >
            <VideoCoverImage
              picture={picture}
              label={m.cover_part({ ratio: `${width}:${height}` })}
              className={cn(look, 'w-full object-cover')}
            />
          </div>
        ))}
      </div>
    </figure>
  );
}
