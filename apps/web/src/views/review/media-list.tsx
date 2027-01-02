import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { VideoCover } from '../../base/ui/video-cover.tsx';
import { m as reviewText } from '../../i18n/review.ts';
import { goneNote } from '../../records/media/original.ts';
import { type ReviewMedia, refreshPosts } from './reviewer-queries.ts';

interface GoneProps {
  readonly poster: string | null;
  readonly alt: string;
  readonly note: string;
}

function Gone({ poster, alt, note }: GoneProps) {
  return (
    <figure className="flex flex-col gap-1">
      {poster === null ? null : (
        <img
          src={poster}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="max-h-80 w-auto self-start rounded-md object-contain"
        />
      )}
      <figcaption className="text-muted-foreground text-sm">{note}</figcaption>
    </figure>
  );
}

function Shown({ media }: { readonly media: ReviewMedia }) {
  const alt = media.altText ?? '';
  const note = goneNote(media.original);
  if (note !== null) return <Gone poster={media.previewUrl} alt={alt} note={note} />;
  if (media.kind === 'image') {
    if (media.previewUrl === null) {
      return (
        <p className="text-muted-foreground text-sm">{reviewText.review_image_unavailable()}</p>
      );
    }
    return (
      <img
        src={media.previewUrl}
        alt={alt}
        width={media.width ?? undefined}
        height={media.height ?? undefined}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="max-h-80 w-auto rounded-md object-contain"
      />
    );
  }
  if (media.playUrl === null) {
    return <p className="text-muted-foreground text-sm">{reviewText.review_video_unavailable()}</p>;
  }
  return (
    <Video
      url={media.playUrl}
      poster={media.previewUrl}
      label={alt === '' ? reviewText.review_video() : alt}
    />
  );
}

interface VideoProps {
  readonly url: string;
  readonly poster: string | null;
  readonly label: string;
}

// Each read of the posts signs fresh URLs that end after 10 minutes. A playing video keeps its URL, since swapping restarts it;
// it moves to the newest one, at the same position, once paused or when the old one fails.
function Video({ url, poster, label }: VideoProps) {
  const queryClient = useQueryClient();
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(url);
  const shown = useRef(url);
  const latest = useRef(url);
  const resumeAt = useRef<number | null>(null);
  const swap = useCallback((): boolean => {
    const video = ref.current;
    if (video === null || shown.current === latest.current) return false;
    resumeAt.current = video.currentTime > 0 ? video.currentTime : null;
    shown.current = latest.current;
    setSrc(latest.current);
    return true;
  }, []);
  useEffect(() => {
    latest.current = url;
    const video = ref.current;
    if (video === null || video.paused || video.error !== null) swap();
  }, [url, swap]);
  const failed = () => {
    if (!swap()) void refreshPosts(queryClient);
  };
  const resume = () => {
    const at = resumeAt.current;
    resumeAt.current = null;
    if (at !== null && ref.current !== null) ref.current.currentTime = at;
  };
  return (
    <video
      ref={ref}
      src={src}
      poster={poster ?? undefined}
      muted
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onPause={swap}
      onError={failed}
      onLoadedMetadata={resume}
      className="max-h-96 w-full rounded-md bg-black"
    />
  );
}

interface MediaListProps {
  readonly media: readonly ReviewMedia[];
  readonly network: string;
}

export function MediaList({ media, network }: MediaListProps) {
  if (media.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {media.map((item, index) => (
        <li key={`${item.id}-${index}`}>
          <Shown media={item} />
          {item.altText === null || item.altText === '' ? null : (
            <p className="mt-1 text-muted-foreground text-xs">
              {reviewText.review_alt_text({ text: item.altText })}
            </p>
          )}
          {item.cover ? (
            <div className="mt-3">
              <VideoCover
                picture={{
                  kind: 'image',
                  url: item.cover.previewUrl,
                  note: goneNote(item.cover.original),
                }}
                use={item.cover.use}
                network={network}
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
