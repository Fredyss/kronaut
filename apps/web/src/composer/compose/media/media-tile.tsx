import { cn } from '@kronaut/ui';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { PickedImage } from '../content/contents.ts';
import { goneFile, type VideoEntry } from './use-video.ts';
import { formatDuration } from './video-text.ts';

export const TILE = 'relative block size-27 shrink-0 overflow-hidden rounded-xl sm:size-29';

const BADGE = 'absolute left-1.5 rounded-sm px-1.5 py-0.5 font-semibold text-[11px] leading-tight';

interface ImageTileProps {
  readonly image: PickedImage;
  readonly position: number;
  readonly open: boolean;
  readonly detailsId: string;
  onToggle(): void;
}

export function ImageTile({ image, position, open, detailsId, onToggle }: ImageTileProps) {
  const described = image.altText.trim() !== '';
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? detailsId : undefined}
      onClick={onToggle}
      className={cn(
        TILE,
        'bg-secondary text-muted-foreground text-xs outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring',
        open && 'outline-2 outline-foreground',
      )}
    >
      <span className="sr-only">{composeText.compose_image_details({ position })}</span>
      {image.damaged ? (
        <span className="px-1.5">{m.file_damaged()}</span>
      ) : image.thumb === null ? (
        <span aria-hidden="true">{composeText.compose_image_position({ position })}</span>
      ) : (
        <img src={image.thumb} alt="" className="size-full object-cover" />
      )}
      {image.aiGenerated ? (
        <span className={cn(BADGE, 'top-1.5 bg-white text-black')}>
          <span aria-hidden="true">{composeText.compose_ai_badge()}</span>
          <span className="sr-only">{composeText.compose_image_ai()}</span>
        </span>
      ) : null}
      <span
        className={cn(
          BADGE,
          'bottom-1.5',
          described ? 'bg-white text-black' : 'bg-black/70 text-white',
        )}
      >
        <span aria-hidden="true">
          {described ? null : '+ '}
          {composeText.compose_alt_badge()}
        </span>
        {described ? null : <span className="sr-only">{composeText.compose_image_no_alt()}</span>}
      </span>
    </button>
  );
}

function Duration({ entry }: { readonly entry: VideoEntry }) {
  const { locale } = useLocale();
  if (entry.phase.kind !== 'ready' || goneFile(entry) !== null) return null;
  const { durationMs } = entry.phase.asset;
  return (
    <span
      aria-hidden="true"
      className="absolute bottom-1.5 left-1.5 flex items-center gap-1.5 rounded-sm bg-black/70 px-1.5 py-0.5 font-semibold text-[11px] text-white leading-tight"
    >
      <svg viewBox="0 0 10 12" fill="currentColor" aria-hidden="true" className="h-2.5 w-2">
        <path d="M0 0v12l10-6z" />
      </svg>
      {durationMs === null ? null : formatDuration(durationMs, locale)}
    </span>
  );
}

export function VideoTile({ entry, name }: { readonly entry: VideoEntry; readonly name: string }) {
  const label = composeText.compose_video_preview({ name });
  const look = cn(
    'size-full object-cover',
    (entry.phase.kind !== 'ready' || goneFile(entry) !== null) && 'opacity-50',
  );
  return (
    <div className={cn(TILE, 'bg-secondary')}>
      {entry.url === null ? null : (
        <video src={entry.url} muted preload="metadata" aria-label={label} className={look} />
      )}
      {entry.url !== null || entry.poster === null ? null : (
        <img src={entry.poster} alt={label} className={look} />
      )}
      <Duration entry={entry} />
    </div>
  );
}
