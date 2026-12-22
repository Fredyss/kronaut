import { cn } from '@kronaut/ui';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { m } from '../../../i18n/post.ts';
import type { Version } from './versions.ts';

interface TabsProps {
  readonly versions: readonly Version[];
  readonly current: string;
  onPick(id: string): void;
}

export function NetworkTabs({ versions, current, onPick }: TabsProps) {
  const uses = Map.groupBy(versions, (version) => version.provider);
  return (
    <fieldset className="flex min-w-0 max-w-full gap-0.5 overflow-x-auto rounded-[11px] bg-accent p-[3px] dark:bg-secondary">
      <legend className="sr-only">{m.networks_label()}</legend>
      {versions.map((version) => {
        const { id, provider, name, own } = version;
        if (provider === null) return null;
        const network = providerUi(provider).name();
        const alone = uses.get(provider)?.length === 1;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={id === current}
            title={name}
            onClick={() => onPick(id)}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-2 rounded-sm px-3 font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring',
              id === current
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <ProviderIcon provider={provider} />
            <span className="max-w-40 truncate">{alone ? network : name}</span>
            {own ? (
              <>
                <span aria-hidden="true">*</span>
                <span className="sr-only">({m.networks_own()})</span>
              </>
            ) : null}
          </button>
        );
      })}
    </fieldset>
  );
}
