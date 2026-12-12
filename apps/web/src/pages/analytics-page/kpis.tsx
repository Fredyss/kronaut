import { useNumberFormat, usePercentFormat, useSignedFormat } from '../../base/locale/format.ts';
import { m as text } from '../../i18n/analytics.ts';
import { engagementRate, type Summary, totalFollowerChange } from './derive.ts';
import { Value } from './value.tsx';

interface TileProps {
  readonly label: string;
  readonly hint: string;
  readonly value: number | null;
  readonly format: (value: number) => string;
}

function Tile({ label, hint, value, format }: TileProps) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="font-semibold text-2xl tabular-nums">
        <Value value={value} format={format} />
      </dd>
      <dd className="text-muted-foreground text-xs">{hint}</dd>
    </div>
  );
}

export function Kpis({ summary }: { readonly summary: Summary }) {
  const number = useNumberFormat();
  const percent = usePercentFormat();
  const signed = useSignedFormat();
  const { totals } = summary;
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <Tile
        label={text.stats_published()}
        hint={text.stats_published_hint()}
        value={totals.destinations}
        format={number}
      />
      <Tile
        label={text.stats_views()}
        hint={text.stats_views_hint()}
        value={totals.metrics.views ?? null}
        format={number}
      />
      <Tile
        label={text.stats_engagements()}
        hint={text.stats_engagements_hint()}
        value={totals.engagements}
        format={number}
      />
      <Tile
        label={text.stats_rate()}
        hint={text.stats_rate_hint()}
        value={engagementRate(totals)}
        format={percent}
      />
      <Tile
        label={text.stats_follower_change()}
        hint={text.stats_follower_change_hint()}
        value={totalFollowerChange(summary.channels)}
        format={signed}
      />
    </dl>
  );
}
