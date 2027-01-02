import { cn, Input, Label, Textarea } from '@kronaut/ui';
import { lazy, type ReactNode, Suspense, useId } from 'react';
import { useFormat } from '../../../base/locale/format.ts';
import { m } from '../../../base/locale/i18n.ts';
import { issueMessage } from '../issues.ts';
import type { QueueChoice, QueueEntry } from './queue-choice.ts';
import type { RepeatControl } from './repeat.ts';
import type { Mode, WhenState } from './when.ts';

const NOTE_MAX = 2000;

const RepeatFields = lazy(() =>
  import('./repeat-fieldset.tsx').then((module) => ({ default: module.RepeatFields })),
);

interface NoteState {
  readonly value: string;
  set(value: string): void;
}

interface WhenFieldsetProps {
  readonly when: WhenState;
  readonly dateId: string;
  readonly timeId: string;
  readonly pending: boolean;
  readonly note?: NoteState | undefined;
  readonly queue?: QueueChoice | undefined;
  readonly repeat?: RepeatControl | undefined;
  readonly extraMode?: ReactNode;
  readonly suggestions?: ReactNode;
  readonly bar?: boolean;
  readonly className?: string;
}

interface NoteFieldProps {
  readonly note: NoteState;
  readonly pending: boolean;
  readonly bar: boolean;
}

function NoteField({ note, pending, bar }: NoteFieldProps) {
  const id = useId();
  const label = m.approval_note_label();
  return (
    <div className="flex w-full flex-col gap-2">
      <Label htmlFor={id} className={cn(bar && 'sr-only')}>
        {label}
      </Label>
      <Textarea
        id={id}
        value={note.value}
        maxLength={NOTE_MAX}
        disabled={pending}
        rows={bar ? 1 : 2}
        placeholder={bar ? label : undefined}
        onChange={(event) => note.set(event.currentTarget.value)}
        className={cn(bar && 'field-sizing-content max-h-28 max-w-2xl resize-none')}
      />
    </div>
  );
}

const MODE =
  'relative inline-flex h-8 items-center rounded-sm px-3 font-medium text-muted-foreground text-sm hover:text-foreground max-sm:px-1.5 max-sm:text-[0.8125rem] has-checked:bg-primary has-checked:text-primary-foreground has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-ring has-focus-visible:outline-offset-1 forced-colors:has-checked:outline-2';

interface ModeOptionProps {
  readonly value: Mode;
  readonly label: string;
  readonly when: WhenState;
  readonly disabled: boolean;
  readonly reasonId?: string | undefined;
}

export function ModeOption({ value, label, when, disabled, reasonId }: ModeOptionProps) {
  return (
    <label className={MODE}>
      <input
        type="radio"
        className="absolute inset-0 size-full appearance-none rounded-sm opacity-0"
        name="mode"
        value={value}
        checked={when.mode === value}
        disabled={disabled}
        aria-describedby={reasonId}
        onChange={() => when.setMode(value)}
      />
      {label}
    </label>
  );
}

function QueueLine({ entry: { channel, queue } }: { readonly entry: QueueEntry }) {
  const next = queue?.upcoming[0];
  const format = useFormat(next?.timezone ?? null);
  const name = channel.displayName;
  if (queue === undefined) return null;
  if (queue.timezone === null) {
    return <li>{m.compose_queue_empty({ channel: name })}</li>;
  }
  if (next === undefined) {
    return (
      <li>{m.compose_issue_on_channel({ channel: name, message: issueMessage('queue_full') })}</li>
    );
  }
  return (
    <li>{m.compose_queue_next({ channel: name, when: format(next.at), tz: next.timezone })}</li>
  );
}

interface QueueLinesProps {
  readonly id: string;
  readonly queue: QueueChoice;
  readonly all: boolean;
}

function QueueLines({ id, queue, all }: QueueLinesProps) {
  const shown = all ? queue.entries : queue.entries.filter((e) => e.queue?.timezone === null);
  if (shown.length === 0) return null;
  return (
    <ul
      id={id}
      className="wrap-anywhere flex w-full flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs leading-normal"
    >
      {shown.map((entry) => (
        <QueueLine key={entry.channel.id} entry={entry} />
      ))}
    </ul>
  );
}

function DateFields({
  when,
  dateId,
  timeId,
  pending,
  bar = false,
}: Pick<WhenFieldsetProps, 'when' | 'dateId' | 'timeId' | 'pending' | 'bar'>) {
  const { date, setDate, time, setTime, tz } = when;
  const label = cn(bar && 'sr-only');
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-2">
        <Label htmlFor={dateId} className={label}>
          {m.compose_date()}
        </Label>
        <Input
          id={dateId}
          type="date"
          value={date}
          disabled={pending}
          onChange={(event) => setDate(event.currentTarget.value)}
          className="w-auto"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={timeId} className={label}>
          {m.compose_time()}
        </Label>
        <Input
          id={timeId}
          type="time"
          value={time}
          disabled={pending}
          onChange={(event) => setTime(event.currentTarget.value)}
          className="w-auto"
        />
      </div>
      <span
        className={cn('py-2.5 text-muted-foreground text-sm', bar && 'max-md:hidden xl:hidden')}
      >
        {m.compose_time_zone({ tz })}
      </span>
    </div>
  );
}

export function WhenFieldset(props: WhenFieldsetProps) {
  const { when, pending, note, queue, repeat, extraMode, bar = false, className } = props;
  const { mode } = when;
  const queueId = useId();
  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className={bar ? 'sr-only' : 'mb-3 font-medium text-sm'}>
        {m.compose_when_title()}
      </legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="inline-flex flex-wrap rounded-md bg-accent p-1 dark:bg-secondary">
          <ModeOption value="asap" label={m.compose_publish_now()} when={when} disabled={pending} />
          <ModeOption value="instant" label={m.compose_schedule()} when={when} disabled={pending} />
          {queue === undefined ? null : (
            <ModeOption
              value="queue"
              label={m.compose_add_to_queue()}
              when={when}
              disabled={pending || queue.empty !== undefined}
              reasonId={queue.empty === undefined ? undefined : queueId}
            />
          )}
          {extraMode}
        </div>
        {mode === 'instant' ? <DateFields {...props} /> : null}
        {mode === 'instant' && repeat !== undefined ? (
          <Suspense fallback={null}>
            <RepeatFields control={repeat} pending={pending} />
          </Suspense>
        ) : null}
        {mode === 'instant' ? props.suggestions : null}
        {queue === undefined ? null : (
          <QueueLines id={queueId} queue={queue} all={mode === 'queue'} />
        )}
        {note === undefined ? null : <NoteField note={note} pending={pending} bar={bar} />}
      </div>
    </fieldset>
  );
}
