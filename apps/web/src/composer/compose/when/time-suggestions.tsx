import { Button } from '@kronaut/ui';
import { useQueries } from '@tanstack/react-query';
import { useId } from 'react';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../../base/api/client.ts';
import { useFormat } from '../../../base/locale/format.ts';
import { m } from '../../../base/locale/i18n.ts';
import {
  type BestTime,
  type BestTimes,
  canCount,
  noTimesText,
  useBasis,
} from '../../../records/channels/best-times.ts';
import { type Channel, channelMetricsQuery } from '../../../records/channels/queries.ts';
import type { WhenState } from './when.ts';

interface SuggestionProps {
  readonly when: WhenState;
  readonly pending: boolean;
}

function localTime(at: string, tz: string): Temporal.PlainDateTime {
  return Temporal.Instant.from(at).toZonedDateTimeISO(tz).toPlainDateTime();
}

function TimeButton({
  best,
  time,
  when,
  pending,
}: SuggestionProps & { readonly best: BestTimes; readonly time: BestTime }) {
  const format = useFormat(when.tz);
  const basis = useBasis();
  const local = localTime(time.nextAt, when.tz);
  const date = local.toPlainDate().toString();
  const clock = local.toPlainTime().toString({ smallestUnit: 'minute' });
  const picked = when.date === date && when.time === clock;
  return (
    <Button
      type="button"
      variant={picked ? 'default' : 'secondary'}
      disabled={pending}
      aria-pressed={picked}
      onClick={() => {
        when.setDate(date);
        when.setTime(clock);
      }}
      className="h-auto max-w-full flex-wrap justify-start gap-x-2 gap-y-0 whitespace-normal py-1.5 text-left text-xs"
    >
      <span>{format(time.nextAt)}</span>
      <span className="font-normal opacity-80">{basis(best, time)}</span>
    </Button>
  );
}

function ChannelLine({
  name,
  best,
  when,
  pending,
}: SuggestionProps & { readonly name: string; readonly best: BestTimes }) {
  if (best.times.length === 0) {
    return <li>{m.compose_issue_on_channel({ channel: name, message: noTimesText(best) })}</li>;
  }
  return (
    <li className="flex flex-wrap items-center gap-2">
      <span className="wrap-break-word min-w-0">{name}</span>
      {best.times.map((time) => (
        <TimeButton key={time.nextAt} best={best} time={time} when={when} pending={pending} />
      ))}
    </li>
  );
}

interface TimeSuggestionsProps extends SuggestionProps {
  readonly workspaceId: string;
  readonly channels: readonly Channel[];
}

export function TimeSuggestions({ workspaceId, channels, when, pending }: TimeSuggestionsProps) {
  const client = useApiClient();
  const titleId = useId();
  const active = channels.filter((channel) => channel.status === 'active');
  const metrics = useQueries({
    queries: active.map((channel) => channelMetricsQuery(client, workspaceId, channel.id)),
  });
  const lines = active.flatMap((channel, index) => {
    const best = metrics[index]?.data?.bestTimes;
    if (best === undefined || best === null || !canCount(channel, best)) return [];
    const times = best.times.filter((time) => Date.parse(time.nextAt) > Date.now());
    const passed = times.length === 0 && best.times.length > 0;
    return passed ? [] : [{ channel, best: { ...best, times } }];
  });
  if (lines.length === 0) return null;
  return (
    <div className="flex w-full flex-col gap-1.5 text-muted-foreground text-xs leading-normal">
      <p id={titleId} className="font-medium">
        {m.best_times_title()}
      </p>
      <ul aria-labelledby={titleId} className="flex flex-col gap-1.5">
        {lines.map(({ channel, best }) => (
          <ChannelLine
            key={channel.id}
            name={channel.displayName}
            best={best}
            when={when}
            pending={pending}
          />
        ))}
      </ul>
    </div>
  );
}
