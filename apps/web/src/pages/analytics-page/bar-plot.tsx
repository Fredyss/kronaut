import type { MouseEvent } from 'react';
import { useNumberFormat } from '../../base/locale/format.ts';

const HEIGHT = 120;
const SLOT = 12;
const BAR = 8;
const RADIUS = 2;
const GAP_HEIGHT = 4;
const LEAST_HEIGHT = 2;

function heightOf(value: Bar['value'], max: number): number {
  if (value === 'missing') return GAP_HEIGHT;
  return value === 0 ? 0 : Math.max(LEAST_HEIGHT, (value / max) * HEIGHT);
}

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

function GridLine({ y, dashed }: { readonly y: number; readonly dashed?: boolean }) {
  return (
    <line
      x1={0}
      x2="100%"
      y1={y}
      y2={y}
      className="stroke-border"
      strokeWidth={1}
      strokeDasharray={dashed ? '2 2' : undefined}
      vectorEffect="non-scaling-stroke"
    />
  );
}

interface Bar {
  readonly key: string;
  readonly value: number | 'missing';
}

function fill(value: Bar['value'], hovered: boolean): string {
  if (hovered) return 'fill-foreground';
  return value === 'missing' ? 'fill-muted-foreground' : 'fill-tag-blue';
}

interface BarPlotProps {
  readonly label: string;
  readonly bars: readonly Bar[];
  readonly ends: readonly [string, string];
  readonly hovered: number | null;
  onHover(index: number | null): void;
}

export function BarPlot({ label, bars, ends, hovered, onHover }: BarPlotProps) {
  const number = useNumberFormat();
  const max = Math.max(1, ...bars.map(({ value }) => (value === 'missing' ? 0 : value)));
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-muted-foreground text-xs">
      <div
        className="flex h-32 flex-col justify-between text-right tabular-nums"
        aria-hidden="true"
      >
        <span>{number(max)}</span>
        <span>{number(0)}</span>
      </div>
      <svg
        viewBox={`0 0 ${bars.length * SLOT} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-32 w-full"
        role="img"
        aria-label={label}
        onMouseMove={(event) => onHover(slotAt(event, bars.length))}
        onMouseLeave={() => onHover(null)}
      >
        <GridLine y={0.5} dashed />
        <GridLine y={HEIGHT - 0.5} />
        {bars.map(({ key, value }, index) => (
          <path
            key={key}
            d={barPath(index * SLOT + (SLOT - BAR) / 2, heightOf(value, max))}
            className={fill(value, hovered === index)}
          />
        ))}
      </svg>
      <div className="col-start-2 flex justify-between">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}
