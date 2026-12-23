import { useState } from 'react';
import { useDateFormat, useNumberFormat } from '../../base/locale/format.ts';
import { m as text } from '../../i18n/analytics.ts';
import { BarPlot } from './bar-plot.tsx';
import { type Summary, type TrendPoint, trendOf } from './derive.ts';
import { Value } from './value.tsx';

type Metric = 'views' | 'engagements';

function useSpan() {
  const date = useDateFormat();
  return ({ from, to }: TrendPoint) =>
    from === to ? date(from) : text.stats_trend_span({ from: date(from), to: date(to) });
}

function PointValue({ point, metric }: { readonly point: TrendPoint; readonly metric: Metric }) {
  const number = useNumberFormat();
  if (point.destinations === 0) return <>{text.stats_trend_nothing()}</>;
  return <Value value={point[metric]} format={number} />;
}

interface MetricPlotProps {
  readonly label: string;
  readonly metric: Metric;
  readonly points: readonly TrendPoint[];
  readonly hovered: number | null;
  onHover(index: number | null): void;
}

function MetricPlot({ label, metric, points, hovered, onHover }: MetricPlotProps) {
  const date = useDateFormat();
  const shown = hovered === null ? undefined : points[hovered];
  const first = points[0];
  const last = points.at(-1);
  if (first === undefined || last === undefined) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <h3>{label}</h3>
        <span className="font-medium tabular-nums">
          {shown === undefined ? null : <PointValue point={shown} metric={metric} />}
        </span>
      </div>
      {points.every((point) => point[metric] === null) ? (
        <p className="text-muted-foreground text-sm">{text.stats_trend_none()}</p>
      ) : (
        <BarPlot
          label={label}
          bars={points.map((point) => ({
            key: point.from,
            value: point[metric] ?? (point.destinations === 0 ? 0 : 'missing'),
          }))}
          ends={[date(first.from), date(last.to)]}
          hovered={hovered}
          onHover={onHover}
        />
      )}
    </div>
  );
}

function TrendTable({ points }: { readonly points: readonly TrendPoint[] }) {
  const number = useNumberFormat();
  const span = useSpan();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground">{text.stats_show_table()}</summary>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="font-normal">{text.stats_trend_when()}</th>
            <th className="text-right font-normal">{text.stats_published()}</th>
            <th className="text-right font-normal">{text.stats_views()}</th>
            <th className="text-right font-normal">{text.stats_engagements()}</th>
          </tr>
        </thead>
        <tbody>
          {points
            .filter((point) => point.destinations > 0)
            .map((point) => (
              <tr key={point.from}>
                <td>{span(point)}</td>
                <td className="text-right tabular-nums">{number(point.destinations)}</td>
                <td className="text-right tabular-nums">
                  <Value value={point.views} format={number} />
                </td>
                <td className="text-right tabular-nums">
                  <Value value={point.engagements} format={number} />
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </details>
  );
}

function hasGap(points: readonly TrendPoint[], metric: Metric): boolean {
  const missing = points.filter((point) => point.destinations > 0 && point[metric] === null);
  return missing.length > 0 && points.some((point) => point[metric] !== null);
}

export function Trend({ summary }: { readonly summary: Summary }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const span = useSpan();
  if (summary.totals.destinations === 0) return null;
  const { unit, points } = trendOf(summary);
  const shown = hovered === null ? undefined : points[hovered];
  const plot = { points, hovered, onHover: setHovered };
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-medium">{text.stats_trend_title({ unit })}</h2>
        <span className="text-muted-foreground text-sm tabular-nums">
          {shown === undefined ? null : span(shown)}
        </span>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <MetricPlot label={text.stats_views()} metric="views" {...plot} />
        <MetricPlot label={text.stats_engagements()} metric="engagements" {...plot} />
      </div>
      {hasGap(points, 'views') || hasGap(points, 'engagements') ? (
        <p className="flex items-center gap-2 text-muted-foreground text-xs">
          <span aria-hidden="true" className="h-1 w-3 shrink-0 bg-muted-foreground" />
          {text.stats_trend_gap()}
        </p>
      ) : null}
      <p className="text-muted-foreground text-xs">{text.stats_trend_note()}</p>
      <TrendTable points={points} />
    </section>
  );
}
