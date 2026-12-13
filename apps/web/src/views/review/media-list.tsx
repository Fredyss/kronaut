import { useEffect, useRef, useState } from 'react';
import { m } from '../../i18n/review.ts';
import type { ReviewMedia } from './reviewer-queries.ts';

function Shown({ media }: { readonly media: ReviewMedia }) {
  const alt = media.altText ?? '';
  if (media.kind === 'image') {
    if (media.previewUrl === null) return null;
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
    return <p className="text-muted-foreground text-sm">{m.review_video_unavailable()}</p>;
  }
  return (
    <Video
      url={media.playUrl}
      poster={media.previewUrl}
      label={alt === '' ? m.review_video() : alt}
    />
  );
}

interface VideoProps {
  readonly url: string;
  readonly poster: string | null;
  readonly label: string;
}

// Each read of the posts signs fresh URLs; swapping src mid-play would restart the video, so a playing one keeps its URL.
function Video({ url, poster, label }: VideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(url);
  useEffect(() => {
    if (ref.current?.paused !== false) setSrc(url);
  }, [url]);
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
      className="max-h-96 w-full rounded-md bg-black"
    />
  );
}

export function MediaList({ media }: { readonly media: readonly ReviewMedia[] }) {
  if (media.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {media.map((item, index) => (
        <li key={index}>
          <Shown media={item} />
        </li>
      ))}
    </ul>
  );
}
