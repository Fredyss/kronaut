import { TagDots } from '../../../content/tags/picker.tsx';
import { postText } from './entries.ts';
import { EntryFrame, type EntryProps } from './frame.tsx';
import { clock, Networks, Notes, Photo, StateDot } from './parts.tsx';
import { mostUrgent } from './state.ts';

export function EntryLine(props: EntryProps) {
  const { entry, formats, channels } = props;
  const { post, at } = entry;
  return (
    <EntryFrame
      {...props}
      className="flex min-h-11 items-stretch rounded-md max-md:justify-center"
      menuClassName="top-1/2 right-1.5 -translate-y-1/2 max-md:hidden"
    >
      {(states) => {
        const { tone } = mostUrgent(states);
        return (
          <>
            <Photo
              plain
              thumbnail={post.thumbnail}
              locale={formats.locale}
              className="w-10 shrink-0 max-md:w-full"
            />
            <span
              className={
                post.thumbnail?.url == null
                  ? 'flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2 py-1 max-md:items-center max-md:px-0'
                  : 'flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2 py-1 max-md:absolute max-md:right-1 max-md:bottom-1 max-md:rounded-full max-md:bg-background/80 max-md:p-1'
              }
            >
              <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
                <StateDot tone={tone} />
                <time
                  dateTime={at}
                  className="shrink-0 font-semibold text-foreground tabular-nums max-md:hidden"
                >
                  {clock(formats, at)}
                </time>
                <span className="flex shrink-0 items-center gap-1 empty:hidden max-md:hidden">
                  <Notes plain entry={entry} channels={channels} locale={formats.locale} />
                </span>
                <span className="flex min-w-0 items-center gap-1 overflow-hidden max-md:hidden">
                  <Networks states={states} max={post.tags.length > 0 ? 2 : 3} />
                  <TagDots tags={post.tags} />
                </span>
              </span>
              <span className="truncate text-xs max-md:hidden">{postText(post)}</span>
            </span>
          </>
        );
      }}
    </EntryFrame>
  );
}
