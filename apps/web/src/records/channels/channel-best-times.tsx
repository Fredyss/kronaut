import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useTimeFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as channelsText } from '../../i18n/channels.ts';
import { type BestTimes, canCount, noTimesText, useBasis } from './best-times.ts';
import { type Channel, channelMetricsQuery } from './queries.ts';

function TimeList({ best }: { readonly best: BestTimes }) {
  const time = useTimeFormat(best.timezone);
  const basis = useBasis();
  return (
    <>
      <ul className="flex flex-col gap-1">
        {best.times.map((entry) => {
          const inputs = { time: time(entry.nextAt) };
          return (
            <li key={`${entry.days} ${entry.hour}`} className="flex flex-wrap gap-x-2">
              <span className="font-medium">
                {entry.days === 'weekdays'
                  ? channelsText.channels_best_times_weekdays(inputs)
                  : channelsText.channels_best_times_weekend(inputs)}
              </span>
              <span className="text-muted-foreground">{basis(best, entry)}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-muted-foreground text-xs">{m.compose_time_zone({ tz: best.timezone })}</p>
    </>
  );
}

interface ChannelBestTimesProps {
  readonly workspaceId: string;
  readonly channel: Channel;
}

export function ChannelBestTimes({ workspaceId, channel }: ChannelBestTimesProps) {
  const client = useApiClient();
  const enabled = channel.status === 'active';
  const metrics = useQuery({ ...channelMetricsQuery(client, workspaceId, channel.id), enabled });
  const best = enabled ? metrics.data?.bestTimes : undefined;
  if (best === undefined || best === null || !canCount(channel, best)) return null;
  return (
    <section className="mt-2 flex flex-col gap-1 text-sm">
      <h3 className="text-muted-foreground text-xs">{m.best_times_title()}</h3>
      {best.times.length === 0 ? (
        <p className="text-muted-foreground">{noTimesText(best)}</p>
      ) : (
        <TimeList best={best} />
      )}
    </section>
  );
}
