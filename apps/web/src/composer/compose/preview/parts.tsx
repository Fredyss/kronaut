import { cn } from '@kronaut/ui';
import type { ReactNode, SyntheticEvent } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { networkBeside } from '../../../base/providers/ui.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { PickedImage } from '../content/contents.ts';
import type { AspectRange } from './aspect.ts';

export type PreviewImage = Pick<PickedImage, 'id' | 'thumb' | 'altText'>;

export interface CardProps {
  readonly channel: Channel;
  readonly text: string;
  readonly images: readonly PreviewImage[];
  readonly video: string | null;
  readonly poster?: string | null;
  readonly aspect: AspectRange | null;
}

export const SHADE = 'shadow-[0_24px_50px_-26px_rgb(0_0_0/0.35)]';

export function Initial({ name, className }: { readonly name: string; className?: string }) {
  const { locale } = useLocale();
  const [first] = new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(name.trim());
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground text-sm',
        className,
      )}
    >
      {first?.segment.toLocaleUpperCase(locale) ?? ''}
    </span>
  );
}

function Header({ channel }: { readonly channel: Channel }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-3.5">
      <Initial name={channel.displayName} />
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-baseline gap-1 text-sm">
          <span className="truncate font-semibold">{channel.displayName}</span>
          {channel.handle === null ? null : (
            <span className="truncate text-muted-foreground">{channel.handle}</span>
          )}
        </span>
        <span className="text-muted-foreground text-xs">
          {networkBeside(channel.displayName, channel.provider)}
        </span>
      </span>
    </header>
  );
}

export function Card({
  channel,
  children,
}: {
  readonly channel: Channel;
  readonly children: ReactNode;
}) {
  return (
    <article
      aria-label={channel.displayName}
      className={cn(
        'flex w-full max-w-md flex-col gap-3 overflow-hidden rounded-[1.25rem] border bg-background pb-4 text-foreground',
        SHADE,
      )}
    >
      <Header channel={channel} />
      {children}
    </article>
  );
}

export function Thumb({
  image,
  index,
  className,
  onLoad,
}: {
  readonly image: PreviewImage;
  readonly index: number;
  readonly className: string;
  readonly onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
}) {
  if (image.thumb === null) return <div className={cn('aspect-square bg-muted', className)} />;
  const alt = image.altText.trim();
  return (
    <img
      src={image.thumb}
      alt={alt === '' ? m.compose_image_preview({ position: index + 1 }) : alt}
      className={cn('object-cover', className)}
      onLoad={onLoad}
    />
  );
}

export function Video({
  video,
  poster = null,
  className,
}: Pick<CardProps, 'video' | 'poster'> & { readonly className: string }) {
  const label = m.compose_video_preview_card();
  const look = cn('w-full bg-black object-contain', className);
  if (video !== null) {
    return (
      <video
        src={video}
        poster={poster ?? undefined}
        muted
        playsInline
        controls
        aria-label={label}
        className={look}
      />
    );
  }
  return poster === null ? null : <img src={poster} alt={label} className={look} />;
}

export function More({ count }: { readonly count: number }) {
  const { locale } = useLocale();
  if (count <= 0) return null;
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-semibold text-white text-xl">
      +{new Intl.NumberFormat(locale).format(count)}
    </span>
  );
}

export function Text({ text, clamp }: { readonly text: string; readonly clamp?: string }) {
  if (text === '') return null;
  return (
    <p
      className={cn('whitespace-pre-wrap break-words px-4 text-[0.9375rem] leading-normal', clamp)}
    >
      {text}
    </p>
  );
}
