import { cn } from '@kronaut/ui';
import { Icon } from '../../../base/ui/icon.tsx';
import { type CardProps, Initial, SHADE, Video } from './parts.tsx';

const ACTIONS = [
  'M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9c0 6-8.5 11-8.5 11z',
  'M12 4a8 8 0 1 1-3.8 15L4 20l1-4.2A8 8 0 0 1 12 4z',
  'M21 3 10 14M21 3l-6.5 18L10 14 3 9.5z',
];

export function Reel({ channel, text, video, poster = null, videoNote = null }: CardProps) {
  return (
    <article
      aria-label={channel.displayName}
      className={cn(
        'relative isolate mx-auto aspect-9/16 h-[clamp(26rem,calc(100svh-17rem),40rem)] max-w-full overflow-hidden rounded-[1.625rem] bg-black text-white',
        SHADE,
      )}
    >
      <Video
        video={video}
        poster={poster}
        videoNote={videoNote}
        className="size-full object-contain"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-b from-transparent to-black/80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-20 flex flex-col gap-5"
      >
        {ACTIONS.map((path) => (
          <Icon key={path} className="size-7">
            <path d={path} />
          </Icon>
        ))}
      </div>
      <div className="pointer-events-none absolute right-16 bottom-19 left-4.5 flex flex-col gap-2.5">
        <span className="flex min-w-0 items-center gap-2.5 font-semibold text-sm">
          <Initial name={channel.displayName} className="size-8 bg-white text-black" />
          <span className="truncate">{channel.handle ?? channel.displayName}</span>
        </span>
        {text === '' ? null : (
          <p className="line-clamp-3 whitespace-pre-wrap break-words text-[0.9375rem] leading-snug">
            {text}
          </p>
        )}
      </div>
    </article>
  );
}
