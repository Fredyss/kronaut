import { cn } from '@kronaut/ui';
import { useLocale } from '../../base/locale/context.ts';
import { m as mediaText } from '../../i18n/media.ts';
import type { LibraryAsset } from '../../records/media/library.ts';
import { kindLabel, stateLabel } from './format.ts';
import { KindIcon } from './kind-icon.tsx';

interface TileProps {
  readonly asset: LibraryAsset;
  onOpen(): void;
}

export function AiBadge() {
  return (
    <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-xs">
      {mediaText.media_ai_badge()}
    </span>
  );
}

export function Preview({
  asset,
  iconClassName,
  alt = '',
  whole = false,
}: {
  readonly asset: Pick<LibraryAsset, 'kind' | 'previewUrl'>;
  readonly iconClassName: string;
  readonly alt?: string;
  readonly whole?: boolean;
}) {
  return asset.previewUrl === null ? (
    <KindIcon kind={asset.kind} className={iconClassName} />
  ) : (
    <img
      src={asset.previewUrl}
      alt={alt}
      className={cn('size-full', whole ? 'object-contain' : 'object-cover')}
    />
  );
}

export function MediaTile({ asset, onOpen }: TileProps) {
  const { locale } = useLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    new Date(asset.createdAt),
  );
  const label =
    asset.kind === 'video'
      ? mediaText.media_open_video({ date })
      : mediaText.media_open_image({ date });
  const state = stateLabel(asset);
  return (
    <li>
      <button
        type="button"
        aria-label={state === null ? label : `${label}, ${state}`}
        onClick={onOpen}
        className="flex w-full flex-col overflow-hidden rounded-xl bg-card text-left text-muted-foreground hover:bg-accent dark:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-muted">
          <Preview asset={asset} iconClassName="size-10" />
          <span className="absolute inset-x-2 top-2 flex flex-wrap gap-1">
            {asset.aiGenerated ? <AiBadge /> : null}
            {state === null ? null : (
              <span className="rounded-lg bg-background px-2 py-0.5 text-xs">{state}</span>
            )}
          </span>
        </span>
        <span className="flex flex-col px-3 py-2.5 text-xs">
          <span className="font-medium text-foreground">{kindLabel(asset)}</span>
          <span>{date}</span>
        </span>
      </button>
    </li>
  );
}
