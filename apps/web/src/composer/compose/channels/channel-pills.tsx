import { cn } from '@kronaut/ui';
import { useId } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { networkBeside, providerUi } from '../../../base/providers/ui.ts';
import type { Channel } from '../../../records/channels/queries.ts';

export interface PillRow {
  readonly channel: Channel;
  readonly brandId: string | null;
  readonly hint: string | null;
  readonly usable: boolean;
}

interface PillsProps {
  readonly rows: readonly PillRow[];
  readonly selected: ReadonlySet<string>;
  readonly disabled: boolean;
  readonly toggle: (ids: readonly string[], on: boolean) => void;
}

const PILL =
  'relative inline-flex h-10 max-w-full items-center gap-2 rounded-full px-4 font-medium text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-foreground has-focus-visible:outline-offset-2 forced-colors:has-checked:outline-2';

function pillLook(on: boolean, usable: boolean): string {
  if (on) return 'bg-primary text-primary-foreground';
  if (usable) return 'text-muted-foreground inset-ring inset-ring-input hover:text-foreground';
  return 'border border-dashed text-muted-foreground';
}

interface PillProps {
  readonly row: PillRow;
  readonly on: boolean;
  readonly disabled: boolean;
  readonly reasonId: string | undefined;
  onToggle(on: boolean): void;
}

function Pill({ row: { channel, usable }, on, disabled, reasonId, onToggle }: PillProps) {
  return (
    <li className="max-w-full">
      <label title={providerUi(channel.provider).name()} className={cn(PILL, pillLook(on, usable))}>
        <input
          type="checkbox"
          className="absolute inset-0 size-full appearance-none rounded-full opacity-0"
          checked={on}
          disabled={disabled || !usable}
          aria-describedby={reasonId}
          onChange={(event) => onToggle(event.currentTarget.checked)}
        />
        <ProviderIcon provider={channel.provider} />
        <span className="truncate">{channel.displayName}</span>
        <span className="sr-only">{networkBeside(channel.displayName, channel.provider)}</span>
      </label>
    </li>
  );
}

interface Reason {
  readonly hint: string;
  readonly names: string[];
  readonly blocking: boolean;
}

function reasonsFor(rows: readonly PillRow[], selected: ReadonlySet<string>): Reason[] {
  const reasons = new Map<string, Reason>();
  for (const { channel, hint, usable } of rows) {
    if (hint === null) continue;
    const blocking = usable && selected.has(channel.id);
    const key = `${blocking} ${hint}`;
    const known = reasons.get(key);
    if (known === undefined) reasons.set(key, { hint, names: [channel.displayName], blocking });
    else known.names.push(channel.displayName);
  }
  return [...reasons.values()];
}

export function ChannelPills({ rows, selected, disabled, toggle }: PillsProps) {
  const prefix = useId();
  const { locale } = useLocale();
  const reasons = reasonsFor(rows, selected);
  const list = new Intl.ListFormat(locale);
  const reasonId = ({ channel, hint, usable }: PillRow) => {
    const blocking = usable && selected.has(channel.id);
    const index = reasons.findIndex((r) => r.hint === hint && r.blocking === blocking);
    return index === -1 ? undefined : `${prefix}-${index}`;
  };
  return (
    <div className="flex flex-col gap-2.5">
      <ul className="flex flex-wrap gap-2">
        {rows.map((row) => (
          <Pill
            key={row.channel.id}
            row={row}
            on={row.usable && selected.has(row.channel.id)}
            disabled={disabled}
            reasonId={reasonId(row)}
            onToggle={(on) => toggle([row.channel.id], on)}
          />
        ))}
      </ul>
      {reasons.map(({ hint, names, blocking }, index) => (
        <p
          key={`${blocking} ${hint}`}
          className={cn('text-xs', blocking ? 'text-destructive' : 'text-muted-foreground')}
        >
          <span className={cn('mr-1.5 font-medium', blocking || 'text-foreground')}>
            {list.format(names)}
          </span>
          <span id={`${prefix}-${index}`}>{hint}</span>
        </p>
      ))}
    </div>
  );
}
