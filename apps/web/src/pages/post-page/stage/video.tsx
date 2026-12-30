import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { m as postText } from '../../../i18n/post.ts';
import { type MediaAsset, refreshPostMedia } from '../../../records/posts/post-media.ts';

const SWAP_LIMIT = 2;

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

// Each read signs a fresh URL that ends after an hour. Swapping it restarts the video, so the first one stays until it fails.
function useStableUrl(asset: MediaAsset) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ url: asset.playUrl, swaps: 0, failed: false });
  const swap = asset.playUrl !== state.url && (state.failed || state.url === null);
  if (swap) setState({ ...state, url: asset.playUrl, failed: false });
  const url = swap ? asset.playUrl : state.url;
  const onError = () => {
    if (state.swaps >= SWAP_LIMIT) return;
    setState({ url, swaps: state.swaps + 1, failed: true });
    if (url === asset.playUrl) void refreshPostMedia(queryClient);
  };
  return { url, onError };
}

export function usePlayer() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [at, setAt] = useState({ time: 0, length: 0 });
  useEffect(() => {
    if (!reducedMotion()) void ref.current?.play?.()?.catch(() => undefined);
  }, []);
  const toggle = useCallback(() => {
    const video = ref.current;
    if (video === null) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  }, []);
  const seek = (time: number) => {
    if (ref.current !== null) ref.current.currentTime = time;
  };
  const sync = () => {
    const video = ref.current;
    if (video === null) return;
    const length = Number.isFinite(video.duration) ? video.duration : 0;
    setAt({ time: video.currentTime, length });
  };
  const events = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onTimeUpdate: sync,
    onLoadedMetadata: sync,
  };
  return { ref, playing, muted, setMuted, at, toggle, seek, events };
}

export type Player = ReturnType<typeof usePlayer>;

interface PlainVideoProps {
  readonly asset: MediaAsset;
  readonly label: string;
}

export function PlainVideo({ asset, label }: PlainVideoProps) {
  const { url, onError } = useStableUrl(asset);
  const ratio =
    asset.width === null || asset.height === null ? '16 / 9' : `${asset.width} / ${asset.height}`;
  if (url === null) return <Unplayable asset={asset} />;
  return (
    <video
      src={url}
      poster={asset.previewUrl ?? undefined}
      muted
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onError={onError}
      style={{ aspectRatio: ratio }}
      className="max-h-[32rem] w-full bg-black object-contain"
    />
  );
}

export function Unplayable({ asset }: { readonly asset: MediaAsset }) {
  return (
    <figure className="flex flex-col">
      {asset.previewUrl === null ? null : (
        <img src={asset.previewUrl} alt="" className="max-h-[32rem] w-full object-contain" />
      )}
      <figcaption className="px-4 py-3 text-muted-foreground text-sm">
        {asset.original === 'cleared' ? m.video_cleared() : postText.media_unplayable()}
      </figcaption>
    </figure>
  );
}

export function LoopVideo({ asset, label, player }: PlainVideoProps & { readonly player: Player }) {
  const { url, onError } = useStableUrl(asset);
  return (
    <video
      ref={player.ref}
      src={url ?? undefined}
      poster={asset.previewUrl ?? undefined}
      muted={player.muted}
      loop
      playsInline
      aria-label={label}
      onError={onError}
      {...player.events}
      className="absolute inset-0 size-full object-contain"
    />
  );
}
