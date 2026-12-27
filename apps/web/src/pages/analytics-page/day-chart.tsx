import { useState } from 'react';
import { useDateFormat, useNumberFormat } from '../../base/locale/format.ts';
import { m as text } from '../../i18n/analytics.ts';
import { BarPlot } from './bar-plot.tsx';
import type { DayCount } from './derive.ts';

interface DayTableProps {
  readonly counts: readonly DayCount[];
  readonly date: (day: string) => string;
  readonly number: (value: number) => string;
}

function DayTable({ counts, date, number }: DayTableProps) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground">{text.stats_show_table()}</summary>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="font-normal">{text.stats_day()}</th>
            <th className="text-right font-normal">{text.stats_published()}</th>
          </tr>
        </thead>
        <tbody>
          {counts.map((count) => (
            <tr key={count.day}>
              <td>{date(count.day)}</td>
              <td className="text-right tabular-nums">{number(count.destinations)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function DayChart({ counts }: { readonly counts: readonly DayCount[] }) {
  const date = useDateFormat();
  const number = useNumberFormat();
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = hovered === null ? undefined : counts[hovered];
  const first = counts[0];
  const last = counts.at(-1);
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-medium">{text.stats_per_day_title()}</h2>
        <span className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
          {shown === undefined
            ? null
            : text.stats_per_day_value({ day: date(shown.day), count: shown.destinations })}
        </span>
      </div>
      <BarPlot
        label={text.stats_per_day_title()}
        bars={counts.map((count) => ({ key: count.day, value: count.destinations }))}
        ends={[
          first === undefined ? '' : date(first.day),
          last === undefined ? '' : date(last.day),
        ]}
        hovered={hovered}
        onHover={setHovered}
      />
      <DayTable counts={counts} date={date} number={number} />
    </section>
  );
}
