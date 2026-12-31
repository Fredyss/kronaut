import { cn } from '@kronaut/ui';
import { type ChangeEvent, useId, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../../../base/ui/icon.tsx';
import { m as composeText } from '../../../i18n/compose.ts';
import type { PickedImage } from '../content/contents.ts';
import type { CoverChannels } from './cover/cover-field.tsx';
import { againId, ImageDetails } from './image-details.tsx';
import { IMAGE_TYPES, MAX_IMAGES, VIDEO_TYPES } from './media.ts';
import { ImageTile, TILE, VideoTile } from './media-tile.tsx';
import type { MediaState } from './use-media.ts';
import { VideoDetails } from './video-details.tsx';

interface MediaSectionProps {
  readonly workspaceId: string;
  readonly fileId: string;
  readonly media: MediaState;
  readonly coverChannels: CoverChannels;
  readonly pending: boolean;
}

const ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',');

type AddTileProps = Pick<MediaSectionProps, 'fileId' | 'media' | 'pending'>;

function AddTile({ fileId, media, pending }: AddTileProps) {
  const hintId = useId();
  const { images, maxSize } = media.images;
  const empty = images.length === 0 && media.video === null;
  const onFiles = (event: ChangeEvent<HTMLInputElement>) => {
    media.pick([...(event.currentTarget.files ?? [])]);
    event.currentTarget.value = '';
    // "Add the video again" is gone once there is a new video, and the focus with it.
    event.currentTarget.focus();
  };
  return (
    <div className="flex min-w-0 items-center gap-4">
      <input
        id={fileId}
        type="file"
        accept={ACCEPT}
        multiple
        aria-describedby={hintId}
        className="peer sr-only"
        disabled={pending || images.length >= MAX_IMAGES}
        onChange={onFiles}
      />
      <label
        htmlFor={fileId}
        title={composeText.compose_images_add()}
        className={cn(
          TILE,
          'grid cursor-pointer place-items-center bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2 peer-disabled:pointer-events-none peer-disabled:opacity-50',
        )}
      >
        <Icon className="size-6">
          <path d="M12 5v14M5 12h14" />
        </Icon>
        <span className="sr-only">{composeText.compose_images_add()}</span>
      </label>
      <p
        id={hintId}
        className={empty ? 'max-w-72 text-muted-foreground text-xs leading-relaxed' : 'sr-only'}
      >
        {composeText.compose_images_hint({ count: MAX_IMAGES, max: maxSize })}{' '}
        {composeText.compose_video_hint({ max: media.maxVideoSize })}
      </p>
    </div>
  );
}

interface Picked {
  readonly id: string | null;
  readonly count: number;
  readonly byFocus?: boolean;
}

function shownIndex(images: readonly PickedImage[], picked: Picked | undefined): number {
  const added = picked !== undefined && images.length > picked.count;
  if (picked?.id === null && !added) return -1;
  const isThere = images.some(({ id }) => id === picked?.id);
  const shown = (image: PickedImage) => (isThere ? image.id === picked?.id : image.damaged);
  const index = added ? -1 : images.findIndex(shown);
  return index === -1 ? images.length - 1 : index;
}

// Which image has its details open. The note on a damaged one can come while somebody works in the details of another:
// those stay open, also afterwards, because a jump would take the focus or the next click.
function useShown(images: readonly PickedImage[]) {
  const [picked, setPicked] = useState<Picked>();
  const pick = (id: string | null) => setPicked({ id, count: images.length });
  const shown = shownIndex(images, picked);
  const held = { id: images[shown]?.id ?? null, count: images.length, byFocus: true };
  const free = (now: Picked | undefined) =>
    now?.byFocus === true && shownIndex(images, now) === shownIndex(images, undefined);
  const focus = {
    onFocus: () => setPicked((now) => now ?? held),
    onBlur: () => setPicked((now) => (free(now) ? undefined : now)),
  };
  return { shown, pick, focus };
}

function Problems({ problems }: Pick<MediaState, 'problems'>) {
  if (problems.length === 0) return null;
  return (
    <ul role="alert" className="flex flex-col gap-0.5 text-destructive text-sm">
      {problems.map((problem) => (
        <li key={problem}>{problem}</li>
      ))}
    </ul>
  );
}

export function MediaSection(props: MediaSectionProps) {
  const { workspaceId, fileId, media, coverChannels, pending } = props;
  const { problems, video } = media;
  const { images, setAlt, setAi, move, remove } = media.images;
  const { shown, pick, focus } = useShown(images);
  const detailsId = `${fileId}-details`;
  const image = images[shown];
  const name = video?.entry.file?.name ?? composeText.compose_video_existing();
  const removed = (removal: () => void) => {
    flushSync(removal);
    document.getElementById(fileId)?.focus();
  };
  const replace = (id: string, file: File) => {
    const by = crypto.randomUUID();
    const done = flushSync(() => {
      if (!media.replaceImage(id, by, file)) return false;
      pick(by);
      return true;
    });
    if (done) document.getElementById(againId(detailsId))?.focus();
  };
  return (
    <section className="flex flex-col gap-3" aria-labelledby={`${fileId}-title`}>
      <h2 id={`${fileId}-title`} className="sr-only">
        {composeText.compose_images_title()}
      </h2>
      <div className="flex flex-wrap gap-2.5">
        {video === null ? null : <VideoTile entry={video.entry} name={name} />}
        {images.length === 0 ? null : (
          <ol className="contents">
            {images.map((item, index) => (
              <li key={item.id}>
                <ImageTile
                  image={item}
                  position={index + 1}
                  open={index === shown}
                  detailsId={detailsId}
                  onToggle={() => pick(index === shown ? null : item.id)}
                />
              </li>
            ))}
          </ol>
        )}
        <AddTile fileId={fileId} media={media} pending={pending} />
      </div>
      <Problems problems={problems} />
      {video === null ? null : (
        <VideoDetails
          key={video.id}
          workspaceId={workspaceId}
          coverChannels={coverChannels}
          video={video}
          name={name}
          disabled={pending}
          onAdd={() => document.getElementById(fileId)?.click()}
          onRemove={() => removed(video.remove)}
        />
      )}
      {image === undefined ? null : (
        <div {...focus}>
          <ImageDetails
            key={image.id}
            id={detailsId}
            image={image}
            index={shown}
            count={images.length}
            disabled={pending}
            onAlt={(altText) => setAlt(image.id, altText)}
            onAi={(aiGenerated) => setAi(image.id, aiGenerated)}
            onMove={(offset) => {
              pick(image.id);
              move(shown, offset);
            }}
            onRemove={() => removed(() => remove(image.id))}
            onReplace={(file) => replace(image.id, file)}
          />
        </div>
      )}
    </section>
  );
}
