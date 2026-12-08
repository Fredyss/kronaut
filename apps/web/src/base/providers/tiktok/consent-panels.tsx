import { brandedContent } from './consent.ts';
import { ConsentNotice } from './consent-notice.tsx';
import { ConsentPanel } from './consent-panel.tsx';
import type { ConsentEntry } from './use-consents.ts';

export function ConsentPanels({
  entries,
  disabled,
}: {
  readonly entries: readonly ConsentEntry[];
  readonly disabled: boolean;
}) {
  if (entries.length === 0) return null;
  const branded = entries.some((entry) => brandedContent(entry.choices));
  return (
    <div className="flex flex-col gap-3">
      {entries.map((entry) => (
        <ConsentPanel key={entry.channel.id} entry={entry} disabled={disabled} />
      ))}
      <ConsentNotice branded={branded} />
    </div>
  );
}
