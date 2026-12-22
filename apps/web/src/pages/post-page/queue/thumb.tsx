import { cn } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { postMediaQuery } from '../../../records/posts/post-media.ts';
import { type PostSummary, postQuery } from '../../../records/posts/queries.ts';
import { Duration, PlayMark } from '../stage/marks.tsx';

function useSeen() {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (element === null || seen) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen]);
  return { ref, seen };
}

function useCover(workspaceId: string, item: PostSummary, seen: boolean) {
  const client = useApiClient();
  const wanted = seen && item.mediaCount > 0;
  const post = useQuery({
    ...postQuery(client, workspaceId, item.id),
    enabled: wanted,
    staleTime: Number.POSITIVE_INFINITY,
  }).data;
  const assets = useQuery({
    ...postMediaQuery(client, workspaceId, post ?? { items: [], variants: [] }),
    enabled: wanted && post !== undefined,
  }).data;
  const first = post?.items[0]?.media[0]?.mediaId;
  return assets?.find((asset) => asset.id === first);
}

export function QueueThumb({
  workspaceId,
  item,
}: {
  readonly workspaceId: string;
  readonly item: PostSummary;
}) {
  const { ref, seen } = useSeen();
  const cover = useCover(workspaceId, item, seen);
  const src = cover?.previewUrl ?? null;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        'relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-[9px] bg-accent text-muted-foreground',
      )}
    >
      {src === null ? (
        <ProviderIcon provider={item.destinations[0]?.provider ?? ''} className="size-5" />
      ) : (
        <img src={src} alt="" className="size-full object-cover" />
      )}
      {cover?.kind === 'video' ? (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 font-semibold text-white text-xs leading-none drop-shadow-[0_0_4px_rgb(0_0_0/0.9)]">
          <PlayMark />
          <Duration ms={cover.durationMs} />
        </span>
      ) : null}
    </span>
  );
}
