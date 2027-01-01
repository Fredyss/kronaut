import { countText, type TextRules } from '@kronaut/compose/text';
import { cn } from '@kronaut/ui';
import { m } from '../../../base/locale/i18n.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import type { LimitItem } from './items.ts';

const NEAR_RATIO = 0.9;
const NEAR = 'text-amber-700 dark:text-amber-400';

interface UsageEntry {
  readonly key: string;
  readonly provider: string;
  readonly label: string;
  readonly rules: TextRules;
  readonly text: string;
}

interface UsageProps {
  readonly item: LimitItem | null;
  readonly entries: readonly UsageEntry[];
  readonly format: (n: number) => string;
  readonly list: (names: string[]) => string;
}

function usage(text: string, rules: TextRules) {
  let worst = { count: 0, max: 0, ratio: -1 };
  for (const { counting, max, urlWeight } of rules.text) {
    const count = countText(text, counting, urlWeight === undefined ? {} : { urlWeight });
    const ratio = max === 0 ? Number.POSITIVE_INFINITY : count / max;
    if (ratio > worst.ratio) worst = { count, max, ratio };
  }
  const { count, max, ratio } = worst;
  return { count, max, over: count > max, near: ratio >= NEAR_RATIO && ratio <= 1 };
}

function nearLine(item: LimitItem | null, channels: string): string {
  if (item === null) return m.compose_limit_near({ channels });
  if (item.kind === 'comment') return m.compose_comment_near({ channels });
  return m.compose_reply_near({ position: item.position, channels });
}

export function Usage({ item, entries, format, list }: UsageProps) {
  const used = entries.map((entry) => ({ ...entry, ...usage(entry.text, entry.rules) }));
  const near = used.filter((entry) => entry.near).map((entry) => entry.label);
  return (
    <div className="text-sm">
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-muted-foreground tabular-nums">
        {used.map((entry) => (
          <li
            key={entry.key}
            className={cn(
              'wrap-anywhere flex items-center gap-1.5',
              entry.near && NEAR,
              entry.over && 'text-destructive',
            )}
          >
            <ProviderIcon provider={entry.provider} className="size-3.5" />
            {m.compose_limit_usage({
              network: entry.label,
              count: format(entry.count),
              max: format(entry.max),
            })}
          </li>
        ))}
      </ul>
      <p role="status" className={cn('not-empty:mt-1.5', NEAR)}>
        {near.length === 0 ? null : nearLine(item, list(near))}
      </p>
    </div>
  );
}
