import { type Client, mediaGet } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useApiClient } from '../../../../base/api/client.ts';
import { useLocale } from '../../../../base/locale/context.ts';
import { m } from '../../../../base/locale/i18n.ts';
import { LoadState } from '../../../../base/ui/load-state.tsx';
import { m as composeText } from '../../../../i18n/compose.ts';
import type { VideoEntry } from '../use-video.ts';

const STEP_MS = 100;

function playUrlQuery(client: Client, workspaceId: string, mediaId: string | null) {
  return {
    queryKey: ['media', workspaceId, 'play', mediaId],
    queryFn: async () =>
      (await mediaGet({ client, path: { workspaceId, mediaId: mediaId ?? '' } })).data.playUrl,
    enabled: mediaId !== null,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  };
}

// The browser plays the picked file when it can. Otherwise Kronaut's copy is used, which exists once the video is ready.
function useSource(workspaceId: string, entry: VideoEntry) {
  const client = useApiClient();
  const [failed, setFailed] = useState<readonly string[]>([]);
  const local = entry.url !== null && !failed.includes(entry.url) ? entry.url : null;
  const ready = entry.phase.kind === 'ready' ? entry.phase.asset.id : null;
  const copy = useQuery(playUrlQuery(client, workspaceId, local === null ? ready : null));
  const source = local ?? copy.data ?? null;
  return {
    source: source !== null && failed.includes(source) ? null : source,
    loading: local === null && ready !== null && copy.isPending,
    fail: (url: string) => setFailed((current) => [...current, url]),
  };
}

interface MomentPickerProps {
  readonly workspaceId: string;
  readonly entry: VideoEntry;
  readonly startMs: number;
  onPick(atMs: number, source: string): void;
  onClose(): void;
}

function Frames({
  source,
  startMs,
  onFail,
  onPick,
}: {
  readonly source: string;
  readonly startMs: number;
  onFail(): void;
  onPick(atMs: number): void;
}) {
  const { locale } = useLocale();
  const video = useRef<HTMLVideoElement>(null);
  const [lengthMs, setLengthMs] = useState(0);
  const [atMs, setAtMs] = useState(startMs);
  const seek = (next: number) => {
    setAtMs(next);
    if (video.current !== null) video.current.currentTime = next / 1000;
  };
  const measure = () => {
    if (video.current === null) return;
    const { duration: seconds, videoWidth } = video.current;
    // A browser that lacks the picture's codec still plays the sound, and says so only here.
    if (videoWidth === 0 || !Number.isFinite(seconds)) {
      onFail();
      return;
    }
    const length = Math.floor(seconds * 1000);
    setLengthMs(length);
    seek(Math.min(atMs, length));
  };
  const seconds = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'second',
    unitDisplay: 'long',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(atMs / 1000);
  return (
    <>
      <video
        ref={video}
        src={source}
        muted
        playsInline
        preload="auto"
        aria-label={composeText.compose_cover_moment_video()}
        onLoadedMetadata={measure}
        onError={onFail}
        className="max-h-80 w-full rounded-md bg-black object-contain"
      />
      <input
        type="range"
        aria-label={composeText.compose_cover_moment_position()}
        aria-valuetext={seconds}
        min={0}
        max={lengthMs}
        step={STEP_MS}
        value={atMs}
        disabled={lengthMs === 0}
        onChange={(event) => seek(Number(event.currentTarget.value))}
        className="w-full accent-primary"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-sm tabular-nums">{seconds}</span>
        <Button type="button" size="sm" disabled={lengthMs === 0} onClick={() => onPick(atMs)}>
          {composeText.compose_cover_moment_use()}
        </Button>
      </div>
    </>
  );
}

export function MomentPicker(props: MomentPickerProps) {
  const { workspaceId, entry, startMs, onPick, onClose } = props;
  const { source, loading, fail } = useSource(workspaceId, entry);
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border p-3">
      <legend className="sr-only">{composeText.compose_cover_moment()}</legend>
      {source !== null ? (
        <Frames
          key={source}
          source={source}
          startMs={startMs}
          onFail={() => fail(source)}
          onPick={(atMs) => onPick(atMs, source)}
        />
      ) : loading ? (
        <LoadState failed={false} />
      ) : (
        <p role="status" className="text-muted-foreground text-sm">
          {entry.phase.kind === 'ready'
            ? composeText.compose_cover_moment_unplayable()
            : composeText.compose_cover_moment_wait()}
        </p>
      )}
      <Button type="button" size="sm" variant="ghost" className="self-start" onClick={onClose}>
        {m.close()}
      </Button>
    </fieldset>
  );
}
