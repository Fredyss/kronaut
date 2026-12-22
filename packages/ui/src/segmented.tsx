import type { ReactNode } from 'react';
import { cn } from './cn.ts';

interface Segment<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly pressed: boolean;
  readonly icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  readonly label: string;
  readonly segments: readonly Segment<T>[];
  onPick(value: T): void;
}

export function Segmented<T extends string>({ label, segments, onPick }: SegmentedProps<T>) {
  return (
    <fieldset className="inline-flex min-w-0 rounded-md bg-accent p-1 dark:bg-secondary">
      <legend className="sr-only">{label}</legend>
      {segments.map((segment) => (
        <button
          key={segment.label}
          type="button"
          aria-pressed={segment.pressed}
          aria-label={segment.icon === undefined ? undefined : segment.label}
          title={segment.icon === undefined ? undefined : segment.label}
          onClick={() => onPick(segment.value)}
          className={cn(
            'inline-flex h-7 items-center rounded-sm px-3 font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring',
            segment.pressed
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {segment.icon ?? segment.label}
        </button>
      ))}
    </fieldset>
  );
}
