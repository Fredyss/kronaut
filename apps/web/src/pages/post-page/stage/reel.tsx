import type { ReactNode } from 'react';
import { Icon } from '../../../base/ui/icon.tsx';
import { m } from '../../../i18n/post.ts';
import { docText } from '../../../records/posts/doc.ts';
import type { MediaAsset } from '../../../records/posts/post-media.ts';
import { Avatar } from './avatar.tsx';
import { PlayMark } from './marks.tsx';
import type { Version } from './versions.ts';
import { LoopVideo, type Player, Unplayable, usePlayer } from './video.tsx';

const CAPTION_MAX = 160;
const CAPTION_LINES = 4;

function fitsCaption(text: string): boolean {
  return text.length <= CAPTION_MAX && text.split('\n').length <= CAPTION_LINES;
}

const CONTROL =
  'grid size-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white';

function Speaker({ muted }: { readonly muted: boolean }) {
  return (
    <Icon className="size-5">
      <path d="M4 9.5v5h3.5L12 18.5v-13l-4.5 4z" />
      {muted ? (
        <path d="m16 9.5 5 5m0-5-5 5" />
      ) : (
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
      )}
    </Icon>
  );
}

function Controls({ player }: { readonly player: Player }) {
  const { playing, muted, at } = player;
  return (
    <>
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <button
          type="button"
          aria-label={playing ? m.video_pause() : m.video_play()}
          onClick={player.toggle}
          className={CONTROL}
        >
          {playing ? (
            <Icon className="size-5">
              <path d="M9 6v12M15 6v12" />
            </Icon>
          ) : (
            <PlayMark />
          )}
        </button>
        <button
          type="button"
          aria-label={muted ? m.video_sound_on() : m.video_sound_off()}
          onClick={() => player.setMuted(!muted)}
          className={CONTROL}
        >
          <Speaker muted={muted} />
        </button>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-4 z-10 h-1 overflow-hidden rounded-full bg-white/35 has-[+input:focus-visible]:outline-2 has-[+input:focus-visible]:outline-white has-[+input:focus-visible]:outline-offset-2"
      >
        <div
          className="h-full rounded-full bg-white"
          style={{ width: `${at.length === 0 ? 0 : (at.time / at.length) * 100}%` }}
        />
      </div>
      <input
        type="range"
        aria-label={m.video_position()}
        min={0}
        max={at.length}
        step={0.1}
        value={at.time}
        onChange={(event) => player.seek(Number(event.currentTarget.value))}
        className="absolute inset-x-4 bottom-2 z-10 h-5 w-auto cursor-pointer opacity-0"
      />
    </>
  );
}

interface CaptionProps {
  readonly version: Version;
  readonly title: string | null;
  readonly text: string;
}

function Caption({ version, title, text }: CaptionProps) {
  return (
    <div className="pointer-events-none absolute right-16 bottom-9 left-5 z-10 flex flex-col gap-2.5 drop-shadow-[0_1px_3px_rgb(0_0_0/0.6)]">
      <p className="flex min-w-0 items-center gap-2.5 font-semibold">
        <Avatar name={version.name} className="size-8 ring-[1.5px] ring-white" />
        <span className="truncate">{version.handle ?? version.name}</span>
      </p>
      {title === null ? null : <p className="break-words font-semibold leading-snug">{title}</p>}
      {text === '' ? null : (
        <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{text}</p>
      )}
    </div>
  );
}

// Part of how the network shows the video, not controls.
function NetworkMarks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-4 bottom-10 z-10 flex flex-col gap-5"
    >
      <Icon className="size-7">
        <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
      </Icon>
      <Icon className="size-7">
        <path d="M4.5 19.5 6 15.6a7.5 7.5 0 1 1 2.8 2.6z" />
      </Icon>
      <Icon className="size-7">
        <path d="M20 4 3.5 10l7 3.5L14 20.5zM10.5 13.5 20 4" />
      </Icon>
    </div>
  );
}

interface ReelProps {
  readonly version: Version;
  readonly asset: MediaAsset;
  readonly label: string;
  readonly title: string | null;
  readonly below: ReactNode;
}

export function Reel({ version, asset, label, title, below }: ReelProps) {
  const player = usePlayer();
  const text = docText(version.items[0]?.doc);
  const fits = fitsCaption(text);
  if (asset.playUrl === null) {
    return (
      <div className="w-full max-w-[24rem] overflow-hidden rounded-[1.625rem] border bg-background shadow-2xl shadow-black/20">
        <Unplayable asset={asset} />
        {below}
      </div>
    );
  }
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative isolate aspect-9/16 h-[max(26rem,calc(100svh-26.5rem))] max-h-[43.75rem] lg:h-[max(26rem,calc(100svh-15rem))] max-w-full overflow-hidden rounded-[1.625rem] bg-black text-white shadow-2xl shadow-black/25">
        <LoopVideo asset={asset} label={label} player={player} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[55%] bottom-0 bg-linear-to-b from-transparent to-black/80"
        />
        <Caption version={version} title={fits ? title : null} text={fits ? text : ''} />
        <NetworkMarks />
        <Controls player={player} />
      </div>
      {fits ? null : <div className="w-full rounded-xl bg-background">{below}</div>}
    </div>
  );
}
