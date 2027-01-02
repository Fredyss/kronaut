import { cn } from '@kronaut/ui';
import { networkBeside, providerUi } from '../../../base/providers/ui.ts';
import { m as calendarText } from '../../../i18n/calendar.ts';
import { postText } from './entries.ts';
import { EntryFrame, type EntryProps } from './frame.tsx';
import { channelName } from './label.ts';
import { clock, Extras, Networks, Notes, Photo, StateDot, StateWord } from './parts.tsx';
import { type DestinationState, mostUrgent } from './state.ts';

interface CardProps extends EntryProps {
  readonly wide?: boolean;
}

function ChannelLine({
  states,
  channels,
  locale,
  className,
}: Pick<EntryProps, 'channels'> & {
  readonly states: readonly DestinationState[];
  readonly locale: string;
  readonly className: string;
}) {
  const [first] = states;
  if (first === undefined) return null;
  const name = channelName(first.destination, channels);
  const [initial] = new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(name.trim());
  return (
    <span className={cn('flex min-w-0 items-center gap-1.75 text-muted-foreground', className)}>
      <span
        aria-hidden="true"
        className="grid size-5 shrink-0 place-items-center rounded-full bg-foreground/10 font-semibold text-[0.625rem] text-foreground"
      >
        {initial?.segment.toLocaleUpperCase(locale)}
      </span>
      <span className="truncate text-[0.8125rem]">{name}</span>
      {states.length > 1 ? (
        <span className="shrink-0 text-[0.8125rem]">
          {calendarText.calendar_more_channels({ count: states.length - 1 })}
        </span>
      ) : null}
    </span>
  );
}

export function EntryCard({ wide = false, ...props }: CardProps) {
  const { entry, formats, channels } = props;
  const { post, at } = entry;
  const { thumbnail } = post;
  const pictured = thumbnail != null;
  const column = !wide;
  return (
    <EntryFrame
      {...props}
      className={cn(
        'grid rounded-[0.875rem]',
        pictured && 'grid-cols-[6rem_minmax(0,1fr)]',
        column && 'md:block',
      )}
      menuClassName="top-2 right-2"
    >
      {(states) => {
        const state = mostUrgent(states);
        return (
          <>
            <Photo
              thumbnail={thumbnail}
              locale={formats.locale}
              className={cn(
                'min-h-full',
                column && 'md:min-h-0',
                column && (thumbnail?.kind === 'video' ? 'md:aspect-4/5' : 'md:aspect-[1.08]'),
              )}
            />
            <span className="col-start-[-2] flex min-w-0 flex-col px-2.75 pt-2.5 pb-2.75">
              <ChannelLine
                states={states}
                channels={channels}
                locale={formats.locale}
                className={cn('mb-1.75 pr-7', column && pictured && 'md:pr-0')}
              />
              <span
                className={cn(
                  'flex flex-wrap items-center gap-x-1.75 text-sm leading-5',
                  column && 'justify-between',
                )}
              >
                <span className="flex items-center gap-1.75">
                  <StateDot tone={state.tone} />
                  <time dateTime={at} className="font-semibold tabular-nums">
                    {clock(formats, at)}
                  </time>
                </span>
                {state.obvious && column ? null : <StateWord state={state} />}
              </span>
              <span className="wrap-anywhere mt-1 mb-2.25 line-clamp-3 text-sm leading-[1.35]">
                {postText(post)}
              </span>
              <span className="flex min-h-3.5 flex-wrap items-center gap-2 text-muted-foreground">
                {wide ? (
                  <NamedNetworks states={states} channels={channels} />
                ) : (
                  <Networks states={states} />
                )}
                <Extras post={post} />
                <Notes entry={entry} channels={channels} locale={formats.locale} />
              </span>
            </span>
          </>
        );
      }}
    </EntryFrame>
  );
}

function NamedNetworks({
  states,
  channels,
}: Pick<EntryProps, 'channels'> & { readonly states: readonly DestinationState[] }) {
  const [only, second] = states;
  if (only !== undefined && second === undefined) {
    const { destination } = only;
    if (networkBeside(channelName(destination, channels), destination.provider) === null) {
      return <Networks states={states} />;
    }
  }
  return states.map((state) => (
    <span key={state.destination.id} className="flex items-center gap-1.5 text-xs">
      <Networks states={[state]} />
      {providerUi(state.destination.provider).name()}
    </span>
  ));
}
