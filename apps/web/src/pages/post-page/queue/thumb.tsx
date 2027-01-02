import { useState } from 'react';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { gone } from '../../../records/media/original.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { Duration, PlayMark } from '../stage/marks.tsx';

export function QueueThumb({ item }: { readonly item: PostSummary }) {
  const [broken, setBroken] = useState<string | null>(null);
  const url = item.thumbnail?.url ?? null;
  const cover = url === null || url === broken ? null : { ...item.thumbnail, url };
  return (
    <span
      aria-hidden="true"
      className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-[9px] bg-accent text-muted-foreground"
    >
      {cover === null ? (
        <ProviderIcon provider={item.destinations[0]?.provider ?? ''} className="size-5" />
      ) : (
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          className="size-full object-cover"
          onError={() => setBroken(cover.url)}
        />
      )}
      {cover?.kind === 'video' && gone(cover.original) === null ? (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 font-semibold text-white text-xs leading-none drop-shadow-[0_0_4px_rgb(0_0_0/0.9)]">
          <PlayMark />
          <Duration ms={cover.durationMs ?? null} />
        </span>
      ) : null}
    </span>
  );
}
