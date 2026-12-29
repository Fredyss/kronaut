import { Segmented } from '@kronaut/ui';
import { lazy, type ReactNode, Suspense, useState } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { loadPreview } from '../load.ts';
import { previewTargets } from './targets.ts';
import type { ContentsState } from './use-contents.ts';

const Previews = lazy(loadPreview);
const NAMED_MAX = 2;

function Empty() {
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-6">
      <div
        aria-hidden="true"
        className="flex w-full flex-col gap-4 rounded-[1.25rem] border border-dashed p-4"
      >
        <div className="flex items-center gap-3">
          <span className="size-9 rounded-full bg-secondary" />
          <span className="h-2.5 w-24 rounded-full bg-secondary" />
        </div>
        <span className="aspect-square rounded-lg bg-secondary" />
        <span className="h-2.5 w-4/5 rounded-full bg-secondary" />
      </div>
      <p className="text-center text-muted-foreground text-sm">
        {composeText.compose_preview_empty()}
      </p>
    </div>
  );
}

function segmentIcon(channel: Channel, named: boolean): ReactNode {
  return (
    <span className="flex items-center gap-2">
      <ProviderIcon provider={channel.provider} />
      {named ? <span className="max-w-28 truncate">{channel.displayName}</span> : null}
    </span>
  );
}

export function PreviewPane({ state }: { readonly state: ContentsState }) {
  const { locale } = useLocale();
  const targets = previewTargets(state, locale);
  const [picked, setPicked] = useState<string | null>(null);
  const shown = targets.find(({ channel }) => channel.id === picked) ?? targets[0];
  return (
    <div className="flex min-h-full flex-col items-center gap-5 px-5 py-6">
      {targets.length < 2 ? null : (
        <div className="max-w-full shrink-0 overflow-x-auto">
          <Segmented
            label={composeText.compose_preview_channel()}
            segments={targets.map(({ channel }) => ({
              value: channel.id,
              label: m.compose_limit_channel({
                channel: channel.displayName,
                network: providerUi(channel.provider).name(),
              }),
              pressed: channel.id === shown?.channel.id,
              icon: segmentIcon(
                channel,
                targets.length <= NAMED_MAX || channel.id === shown?.channel.id,
              ),
            }))}
            onPick={setPicked}
          />
        </div>
      )}
      <div className="flex w-full flex-1 flex-col items-center justify-center *:w-full *:max-w-88">
        <Suspense fallback={null}>
          <Previews targets={shown === undefined ? [] : [shown]} empty={<Empty />} stacked bare />
        </Suspense>
      </div>
    </div>
  );
}
