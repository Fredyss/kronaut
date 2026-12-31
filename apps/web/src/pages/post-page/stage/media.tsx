import { cn } from '@kronaut/ui';
import { useId } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { m as postText } from '../../../i18n/post.ts';
import { DownloadButton } from '../../../records/media/download-button.tsx';
import { KeepButton, KeepNote } from '../../../records/media/keep.tsx';
import { goneNote } from '../../../records/media/original.ts';
import type { MediaAsset } from '../../../records/posts/post-media.ts';
import type { Assets, Item } from './versions.ts';
import { PlainVideo } from './video.tsx';

type ItemMedia = Item['media'][number];

function mediaLabel(asset: MediaAsset | undefined, position: number): string {
  if (asset === undefined) return postText.media_file({ position });
  return asset.kind === 'video'
    ? postText.media_video({ position })
    : postText.media_image({ position });
}

function altOf({ altText }: ItemMedia): string | null {
  const alt = altText?.trim() ?? '';
  return alt === '' ? null : alt;
}

interface PieceProps {
  readonly media: ItemMedia;
  readonly asset: MediaAsset | undefined;
  readonly position: number;
  readonly large: boolean;
}

function Piece({ media, asset, position, large }: PieceProps) {
  const label = altOf(media) ?? mediaLabel(asset, position);
  if (asset?.kind === 'video') return <PlainVideo asset={asset} label={label} />;
  if (asset === undefined || asset.previewUrl === null) {
    return (
      <p className="grid aspect-square w-full place-items-center bg-muted p-6 text-center text-muted-foreground text-sm">
        {goneNote(asset?.original) ?? postText.media_unavailable()}
      </p>
    );
  }
  return (
    <img
      src={asset.previewUrl}
      alt={label}
      width={asset.width ?? undefined}
      height={asset.height ?? undefined}
      className={cn('h-auto w-full bg-muted object-contain', large ? 'max-h-[40rem]' : 'max-h-80')}
    />
  );
}

// A lead picture beside a column of two keeps every piece whole and in one view when the count fills rows of three.
function gridOf(count: number): { readonly list: string; readonly lead: string } {
  if (count === 1) return { list: '', lead: '' };
  if (count % 3 === 0) return { list: 'grid-cols-3', lead: 'col-span-2 row-span-2' };
  return { list: 'grid-cols-2', lead: count % 2 === 1 ? 'col-span-full' : '' };
}

interface MediaProps {
  readonly item: Item;
  readonly assets: Assets;
  readonly loading: boolean;
}

interface FileProps {
  readonly workspaceId: string;
  readonly asset: MediaAsset;
  // What the file is called beside others of the same post.
  readonly name: string | null;
  readonly nameId: string;
  readonly canKeep: boolean;
}

function FileLinks({ workspaceId, asset, name, nameId, canKeep }: FileProps) {
  const noteId = useId();
  const link = 'ml-2 h-auto p-0 text-[13px]';
  return (
    <>
      <DownloadButton
        workspaceId={workspaceId}
        asset={asset}
        label={name === null ? undefined : postText.media_download_named({ name })}
        variant="link"
        className={link}
      />
      <span className="block empty:hidden">
        <KeepNote id={noteId} asset={asset} />
        {canKeep ? (
          <KeepButton
            workspaceId={workspaceId}
            asset={asset}
            describedBy={name === null ? noteId : `${nameId} ${noteId}`}
            variant="link"
            className={link}
          />
        ) : null}
      </span>
    </>
  );
}

interface MediaFactsProps extends MediaProps {
  readonly workspaceId: string;
  readonly canKeep: boolean;
}

export function Pieces({ item, assets, loading }: MediaProps) {
  const { media } = item;
  if (media.length === 0) return null;
  if (loading) return <div className="aspect-4/5 w-full animate-pulse bg-muted" />;
  const grid = gridOf(media.length);
  return (
    <ul className={cn('grid gap-0.5', grid.list)}>
      {media.map((piece, index) => (
        <li
          key={`${piece.mediaId}-${piece.position}`}
          className={cn('flex min-w-0 items-center bg-muted', index === 0 && grid.lead)}
        >
          <Piece
            media={piece}
            asset={assets.get(piece.mediaId)}
            position={index + 1}
            large={index === 0 && (media.length === 1 || grid.lead !== '')}
          />
        </li>
      ))}
    </ul>
  );
}

function countLine(kinds: readonly (string | undefined)[]): string[] {
  const images = kinds.filter((kind) => kind === 'image').length;
  const videos = kinds.filter((kind) => kind === 'video').length;
  return [
    ...(images === 0 ? [] : [m.post_images({ count: images })]),
    ...(videos === 0 ? [] : [postText.media_videos({ count: videos })]),
  ];
}

interface FileFactsProps extends Pick<FileProps, 'workspaceId' | 'canKeep'> {
  readonly piece: Item['media'][number];
  readonly asset: MediaAsset | undefined;
  // Null for the only file of a post.
  readonly position: number | null;
}

function FileFacts({ workspaceId, piece, asset, position, canKeep }: FileFactsProps) {
  const nameId = useId();
  const text = altOf(piece);
  const name = position === null ? null : mediaLabel(asset, position);
  return (
    <li tabIndex={-1} className="break-words outline-none">
      <span id={nameId}>
        {name === null ? null : `${name} · `}
        {text === null ? postText.media_no_alt() : postText.media_alt({ text })}
      </span>
      {asset === undefined ? null : (
        <FileLinks
          workspaceId={workspaceId}
          asset={asset}
          name={name}
          nameId={nameId}
          canKeep={canKeep}
        />
      )}
    </li>
  );
}

export function MediaFacts(props: MediaFactsProps) {
  const { workspaceId, item, assets, loading, canKeep } = props;
  if (item.media.length === 0 || loading) return null;
  const counts = countLine(item.media.map(({ mediaId }) => assets.get(mediaId)?.kind));
  return (
    <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
      {counts.length === 0 ? null : (
        <p className="font-medium">
          {counts.map((count) => (
            <span key={count} className="mr-2 last:mr-0">
              {count}
            </span>
          ))}
        </p>
      )}
      <ul className="flex flex-col gap-0.5">
        {item.media.map((piece, index) => (
          <FileFacts
            key={`${piece.mediaId}-${piece.position}`}
            workspaceId={workspaceId}
            piece={piece}
            asset={assets.get(piece.mediaId)}
            position={item.media.length === 1 ? null : index + 1}
            canKeep={canKeep}
          />
        ))}
      </ul>
    </div>
  );
}
