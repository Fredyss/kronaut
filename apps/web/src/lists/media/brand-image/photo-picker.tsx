import { Button } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { type ReactNode, useId } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as mediaText } from '../../../i18n/media.ts';
import { type LibraryAsset, libraryQuery } from '../../../records/media/library.ts';
import { goneNote, usable } from '../../../records/media/original.ts';
import { useNoteInStep } from '../../../records/media/use-note-in-step.ts';
import { KindIcon } from '../kind-icon.tsx';
import { Preview } from '../tile.tsx';
import { PhotoUpload, type PhotoUploadState } from './photo-upload.tsx';

interface PhotoTileProps {
  readonly group: string;
  readonly label: string;
  readonly checked: boolean;
  readonly children: ReactNode;
  onPick(): void;
}

function PhotoTile({ group, label, checked, children, onPick }: PhotoTileProps) {
  return (
    <label className="relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-md bg-muted text-center text-muted-foreground text-xs has-checked:ring-2 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-ring has-focus-visible:outline-offset-2">
      <input
        type="radio"
        name={group}
        aria-label={label}
        checked={checked}
        onChange={onPick}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      {children}
    </label>
  );
}

type LibraryTileProps = Omit<PhotoTileProps, 'label' | 'children'> & {
  readonly asset: LibraryAsset;
};

function LibraryTile({ asset, ...tile }: LibraryTileProps) {
  const { locale } = useLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const name =
    asset.altText ??
    mediaText.media_brand_photo_of({ date: date.format(new Date(asset.createdAt)) });
  const note = goneNote(asset.original);
  return (
    <PhotoTile {...tile} label={note === null ? name : `${name}, ${note}`}>
      {note === null ? (
        <Preview asset={asset} iconClassName="size-6" />
      ) : (
        <span className="px-1">{note}</span>
      )}
    </PhotoTile>
  );
}

interface PhotoPickerProps {
  readonly workspaceId: string;
  readonly photoId: string | null;
  readonly required: boolean;
  readonly error: string | null;
  readonly damaged: boolean | null;
  readonly upload: PhotoUploadState;
  onChange(photoId: string | null): void;
}

export function PhotoPicker(props: PhotoPickerProps) {
  const { workspaceId, photoId, required, error, damaged, upload, onChange } = props;
  const client = useApiClient();
  const group = useId();
  const library = useInfiniteQuery(libraryQuery(client, workspaceId, 'image'));
  const images = library.data?.pages
    .flatMap((page) => page.items)
    .filter((asset) => usable(asset.original));
  const picked = images?.find((asset) => asset.id === photoId);
  const shown = picked === undefined ? null : picked.original === 'damaged';
  useNoteInStep(workspaceId, { shown, said: damaged });
  const elsewhere = photoId !== null && images !== undefined && picked === undefined;
  const label = mediaText.media_brand_photo();
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1.5 font-medium text-sm">
        {required ? label : mediaText.media_brand_optional({ label })}
      </legend>
      {images === undefined ? (
        <LoadState failed={library.isError} />
      ) : images.length === 0 && !elsewhere ? (
        <p className="text-muted-foreground text-sm">{mediaText.media_brand_photo_empty()}</p>
      ) : (
        <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto p-1 sm:grid-cols-5">
          {required ? null : (
            <PhotoTile
              group={group}
              label={mediaText.media_brand_photo_none()}
              checked={photoId === null}
              onPick={() => onChange(null)}
            >
              {mediaText.media_brand_photo_none()}
            </PhotoTile>
          )}
          {elsewhere ? (
            <PhotoTile
              group={group}
              label={mediaText.media_brand_photo_current()}
              checked
              onPick={() => undefined}
            >
              <KindIcon kind="image" className="size-6" />
            </PhotoTile>
          ) : null}
          {images.map((asset) => (
            <LibraryTile
              key={asset.id}
              asset={asset}
              group={group}
              checked={asset.id === photoId}
              onPick={() => onChange(asset.id)}
            />
          ))}
        </div>
      )}
      {library.hasNextPage ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="self-start"
          disabled={library.isFetchingNextPage}
          onClick={() => void library.fetchNextPage()}
        >
          {mediaText.media_load_more()}
        </Button>
      ) : null}
      <PhotoUpload upload={upload} />
      {error === null ? null : (
        <p role="status" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </fieldset>
  );
}
