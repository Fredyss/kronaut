import { useNumberFormat, useSignedFormat } from '../../base/locale/format.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m as text } from '../../i18n/analytics.ts';
import type { Channel } from '../../records/channels/queries.ts';
import { byEngagements, type ChannelSummary, followerChange, latestFollowers } from './derive.ts';
import { Value } from './value.tsx';

interface ChannelTableProps {
  readonly channels: readonly ChannelSummary[];
  readonly names: ReadonlyMap<string, Channel>;
}

function Bar({ value, max }: { readonly value: number | null; readonly max: number }) {
  const share = value === null || max === 0 ? 0 : value / max;
  return (
    <div className="h-2 w-24 rounded-full bg-muted" aria-hidden="true">
      <div className="h-2 rounded-full bg-tag-blue" style={{ width: `${share * 100}%` }} />
    </div>
  );
}

export function ChannelTable({ channels, names }: ChannelTableProps) {
  const number = useNumberFormat();
  const signed = useSignedFormat();
  const ranked = byEngagements(channels);
  const max = Math.max(0, ...ranked.map((row) => row.engagements ?? 0));
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <h2 className="font-medium">{text.stats_channels_title()}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 pr-3 font-normal">{text.stats_channel()}</th>
              <th className="py-1 pr-3 text-right font-normal">{text.stats_published()}</th>
              <th className="py-1 pr-3 font-normal" colSpan={2}>
                {text.stats_engagements()}
              </th>
              <th className="py-1 pr-3 text-right font-normal">{text.stats_views()}</th>
              <th className="py-1 pr-3 text-right font-normal">{text.stats_followers()}</th>
              <th className="py-1 text-right font-normal">{text.stats_follower_change()}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((row) => (
              <tr key={row.channelId} className="border-t">
                <td className="py-2 pr-3">
                  <span className="font-medium">
                    {names.get(row.channelId)?.displayName ?? providerUi(row.provider).name()}
                  </span>
                  <span className="block text-muted-foreground text-xs">
                    {providerUi(row.provider).name()}
                  </span>
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">{number(row.destinations)}</td>
                <td className="py-2 pr-2 text-right tabular-nums">
                  <Value value={row.engagements} format={number} />
                </td>
                <td className="py-2 pr-3">
                  <Bar value={row.engagements} max={max} />
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  <Value value={row.metrics.views ?? null} format={number} />
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  <Value value={latestFollowers(row)} format={number} />
                </td>
                <td className="py-2 text-right tabular-nums">
                  <Value value={followerChange(row)} format={signed} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
