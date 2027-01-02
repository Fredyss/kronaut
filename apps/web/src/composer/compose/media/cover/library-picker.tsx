import { Button } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../../base/api/client.ts';
import { useLocale } from '../../../../base/locale/context.ts';
import { m } from '../../../../base/locale/i18n.ts';
import { LoadState } from '../../../../base/ui/load-state.tsx';
import { m as composeText } from '../../../../i18n/compose.ts';
import { type LibraryAsset, libraryQuery } from '../../../../records/media/library.ts';
import { goneNote } from '../../../../records/media/original.ts';
import type { PickedImage } from '../../content/contents.ts';
import { libraryImage } from '../../from-post.ts';

interface LibraryPickerProps {
  readonly workspaceId: string;
  onPick(image: PickedImage): void;
  onClose(): void;
}

export function LibraryPicker({ workspaceId, onPick, onClose }: LibraryPickerProps) {
  const client = useApiClient();
  const { locale } = useLocale();
  const library = useInfiniteQuery(libraryQuery(client, workspaceId, 'image'));
  const images = library.data?.pages
    .flatMap((page) => page.items)
    .flatMap((asset) => {
      const image = libraryImage(asset);
      return image === null ? [] : [{ asset, image }];
    });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const nameOf = ({ altText, createdAt, original }: LibraryAsset) => {
    const name =
      altText ??
      composeText.compose_cover_library_image({ date: date.format(new Date(createdAt)) });
    const note = goneNote(original);
    return note === null ? name : `${name}, ${note}`;
  };
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-lg border p-3">
      <legend className="sr-only">{composeText.compose_cover_library()}</legend>
      {images === undefined ? (
        <LoadState failed={library.isError} />
      ) : images.length === 0 && !library.hasNextPage ? (
        <p className="text-muted-foreground text-sm">{composeText.compose_cover_library_empty()}</p>
      ) : (
        <ul className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto p-1 sm:grid-cols-5">
          {images.map(({ asset, image }) => (
            <li key={asset.id}>
              <button
                type="button"
                aria-label={nameOf(asset)}
                onClick={() => onPick(image)}
                className="block aspect-square w-full overflow-hidden rounded-md bg-muted outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {image.thumb === null ? (
                  <span className="px-1 text-muted-foreground text-xs">
                    {goneNote(asset.original)}
                  </span>
                ) : (
                  <img src={image.thumb} alt="" className="size-full object-cover" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {library.hasNextPage ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={library.isFetchingNextPage}
            onClick={() => void library.fetchNextPage()}
          >
            {composeText.compose_cover_library_more()}
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          {m.close()}
        </Button>
      </div>
    </fieldset>
  );
}
