import type { ReactNode } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { minutesText } from '../../../base/locale/minutes.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { Initial } from './parts.tsx';

export interface PreviewReply {
  readonly label: string;
  readonly text: string;
  readonly delayMinutes: number | null;
}

interface RepliesProps {
  readonly channel: Channel;
  readonly replies: readonly PreviewReply[];
  readonly children: ReactNode;
}

export function WithReplies({ channel, replies, children }: RepliesProps) {
  const { locale } = useLocale();
  const written = replies.filter(({ text }) => text.trim() !== '');
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {children}
      {written.length === 0 ? null : (
        <ol className="flex flex-col">
          {written.map(({ label, text, delayMinutes }) => (
            <li key={label} className="group flex gap-3 px-4">
              <span className="flex flex-col items-center gap-1.5">
                <Initial name={channel.displayName} className="size-7 text-xs" />
                <span aria-hidden="true" className="w-px flex-1 bg-border group-last:hidden" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-4 text-sm leading-normal">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-semibold">{channel.displayName}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">{label}</span>
                </span>
                {delayMinutes === null ? null : (
                  <span className="text-muted-foreground text-xs">
                    {composeText.compose_delay_after({ time: minutesText(locale, delayMinutes) })}
                  </span>
                )}
                <p className="whitespace-pre-wrap break-words">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
