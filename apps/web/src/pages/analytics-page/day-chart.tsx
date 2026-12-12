import { type MouseEvent, useState } from 'react';
import { useDateFormat, useNumberFormat } from '../../base/locale/format.ts';
import { m as text } from '../../i18n/analytics.ts';
import type { DayCount } from './derive.ts';

const HEIGHT = 120;
const SLOT = 12;
const BAR = 8;
const RADIUS = 2;

function barPath(x: number, height: number): string {
  if (height <= 0) return '';
  const top = HEIGHT - height;
  const r = Math.min(RADIUS, height);
  return `M${x},${HEIGHT}V${top + r}Q${x},${top} ${x + r},${top}H${x + BAR - r}Q${x + BAR},${top} ${x + BAR},${top + r}V${HEIGHT}Z`;
}

function slotAt(event: MouseEvent<SVGSVGElement>, slots: number): number | null {
  const box = event.currentTarget.getBoundingClientRect();
  if (box.width === 0) return null;
  const index = Math.floor(((event.clientX - box.left) / box.width) * slots);
  return index >= 0 && index < slots ? index : null;
}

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
  const max = Math.max(1, ...counts.map((count) => count.destinations));
  const width = counts.length * SLOT;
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
      <div className="flex gap-2">
        <div
          className="flex h-32 flex-col justify-between text-right text-muted-foreground text-xs tabular-nums"
          aria-hidden="true"
        >
          <span>{number(max)}</span>
          <span>{number(0)}</span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="h-32 w-full"
          role="img"
          aria-label={text.stats_per_day_title()}
          onMouseMove={(event) => setHovered(slotAt(event, counts.length))}
          onMouseLeave={() => setHovered(null)}
        >
          <line
            x1={0}
            x2={width}
            y1={0.5}
            y2={0.5}
            className="stroke-border"
            strokeWidth={1}
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={0}
            x2={width}
            y1={HEIGHT - 0.5}
            y2={HEIGHT - 0.5}
            className="stroke-border"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          {counts.map((count, index) => (
            <path
              key={count.day}
              d={barPath(index * SLOT + (SLOT - BAR) / 2, (count.destinations / max) * HEIGHT)}
              className={hovered === index ? 'fill-foreground' : 'fill-tag-blue'}
            />
          ))}
        </svg>
      </div>
      <div className="flex justify-between pl-6 text-muted-foreground text-xs">
        <span>{first === undefined ? null : date(first.day)}</span>
        <span>{last === undefined ? null : date(last.day)}</span>
      </div>
      <DayTable counts={counts} date={date} number={number} />
    </section>
  );
}
