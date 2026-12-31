import { SettingsCard } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { useNumberFormat } from '../../base/locale/format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useAmount } from './amount.ts';
import type { Clearing } from './clearing.ts';

type Held = Clearing['held'][number];

const TEXTS = {
  kept: { why: workspaceText.storage_held_kept, hint: workspaceText.storage_held_kept_hint },
  damaged: {
    why: workspaceText.storage_held_damaged,
    hint: workspaceText.storage_held_damaged_hint,
  },
  in_use: { why: workspaceText.storage_held_in_use, hint: workspaceText.storage_held_in_use_hint },
  repeats: {
    why: workspaceText.storage_held_repeats,
    hint: workspaceText.storage_held_repeats_hint,
  },
  no_published_post: {
    why: workspaceText.storage_held_no_published_post,
    hint: workspaceText.storage_held_no_published_post_hint,
  },
  thumbnail_damaged: {
    why: workspaceText.storage_held_thumbnail_damaged,
    hint: workspaceText.storage_held_thumbnail_damaged_hint,
  },
} as const satisfies Record<Held['reason'], unknown>;

function HeldGroup({ held }: { readonly held: Held }) {
  const amount = useAmount();
  const number = useNumberFormat();
  const { why, hint } = TEXTS[held.reason];
  const more = held.count - held.videos.length;
  return (
    <section aria-label={why()} className="flex flex-col gap-2 px-6 py-4 text-sm">
      <div className="flex items-baseline justify-between gap-4">
        <h4 className="font-medium">{why()}</h4>
        <span className="shrink-0">{amount(held)}</span>
      </div>
      <p className="text-muted-foreground">{hint()}</p>
      <ul className="flex flex-col gap-1">
        {held.videos.map(({ mediaId, name }) => (
          <li key={mediaId} className="min-w-0">
            <Link
              to="/media"
              search={{ video: mediaId }}
              className="block w-fit max-w-full truncate underline underline-offset-4"
            >
              {name ?? workspaceText.storage_unnamed()}
            </Link>
          </li>
        ))}
        {more > 0 ? (
          <li className="text-muted-foreground">
            {workspaceText.storage_more({ count: more, shown: number(more) })}
          </li>
        ) : null}
      </ul>
    </section>
  );
}

export function HeldCard({ held }: { readonly held: Clearing['held'] }) {
  if (held.length === 0) return null;
  return (
    <SettingsCard title={workspaceText.storage_held_title()}>
      <p className="px-6 py-4 text-muted-foreground text-sm">
        {workspaceText.storage_held_intro()}
      </p>
      {held.map((group) => (
        <HeldGroup key={group.reason} held={group} />
      ))}
    </SettingsCard>
  );
}
