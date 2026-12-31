import { Button, Segmented } from '@kronaut/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { lazy, Suspense, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode } from '../../base/api/errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as mediaText } from '../../i18n/media.ts';
import { type LibraryKind, libraryQuery } from '../../records/media/library.ts';
import { AssetPanel } from './panel.tsx';
import { MediaTile } from './tile.tsx';
import { useLinkedVideo } from './use-linked-video.ts';
import { useOpenAsset } from './use-open-asset.ts';

const MakeDialog = lazy(async () => ({
  default: (await import('./brand-image/make-dialog.tsx')).MakeDialog,
}));

const FILTERS = [
  { value: 'all', label: () => mediaText.media_filter_all() },
  { value: 'image', label: () => mediaText.media_filter_images() },
  { value: 'video', label: () => mediaText.media_filter_videos() },
] as const;

function KindFilter({
  kind,
  onChange,
}: {
  readonly kind: LibraryKind | null;
  onChange(kind: LibraryKind | null): void;
}) {
  return (
    <Segmented
      label={mediaText.media_filter_label()}
      segments={FILTERS.map(({ value, label }) => ({
        value,
        label: label(),
        pressed: value === (kind ?? 'all'),
      }))}
      onPick={(value) => onChange(value === 'all' ? null : value)}
    />
  );
}

function EmptyState({ filtered }: { readonly filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-12 text-center">
      <h2 className="font-medium text-lg">
        {filtered ? mediaText.media_empty_filtered() : mediaText.media_empty_title()}
      </h2>
      {filtered ? null : (
        <p className="text-muted-foreground text-sm">{mediaText.media_empty_body()}</p>
      )}
    </div>
  );
}

interface MediaLibraryProps {
  readonly workspaceId: string;
  readonly canMake: boolean;
}

export function MediaLibrary({ workspaceId, canMake }: MediaLibraryProps) {
  const client = useApiClient();
  const [kind, setKind] = useState<LibraryKind | null>(null);
  const [making, setMaking] = useState<{ readonly basedOn: string | null } | null>(null);
  const library = useInfiniteQuery(libraryQuery(client, workspaceId, kind));
  const items = library.data?.pages.flatMap((page) => page.items);
  const { open, setOpened } = useOpenAsset(workspaceId, items);
  const linkProblem = useLinkedVideo(workspaceId, setOpened);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <KindFilter kind={kind} onChange={setKind} />
        {canMake && errorCode(library.error) !== 'forbidden' ? (
          <Button size="sm" onClick={() => setMaking({ basedOn: null })}>
            {mediaText.media_brand_make()}
          </Button>
        ) : null}
      </div>
      {library.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {m.error_generic()}
        </p>
      ) : null}
      {linkProblem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {linkProblem}
        </p>
      )}
      {items === undefined ? null : items.length === 0 ? (
        <EmptyState filtered={kind !== null} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((asset) => (
            <MediaTile key={asset.id} asset={asset} onOpen={() => setOpened(asset)} />
          ))}
        </ul>
      )}
      {library.hasNextPage ? (
        <Button
          variant="outline"
          className="self-center"
          disabled={library.isFetchingNextPage}
          onClick={() => void library.fetchNextPage()}
        >
          {mediaText.media_load_more()}
        </Button>
      ) : null}
      {open === null ? null : (
        <AssetPanel
          key={open.id}
          workspaceId={workspaceId}
          asset={open}
          canDraft={canMake}
          onClose={() => setOpened((now) => (now?.id === open.id ? null : now))}
          onMakeAgain={
            canMake && open.brandImage
              ? () => {
                  setOpened(null);
                  setMaking({ basedOn: open.id });
                }
              : null
          }
        />
      )}
      {making === null ? null : (
        <Suspense>
          <MakeDialog
            workspaceId={workspaceId}
            basedOn={making.basedOn}
            onMade={(made) => {
              setMaking(null);
              if (kind === 'video') setKind(null);
              setOpened({ ...made, brandImage: true, previewUrl: null, usageCount: null });
            }}
            onClose={() => setMaking(null)}
          />
        </Suspense>
      )}
    </>
  );
}
