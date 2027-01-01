import type { MediaGetResponse } from '@kronaut/sdk';
import { Button, cn } from '@kronaut/ui';
import { useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { handFocusOn } from '../../base/ui/hand-focus-on.ts';
import { ignoreHeldEnter, useOnePress } from '../../base/ui/one-press.ts';
import { useClearingDay } from './clearing-day.ts';
import { useKeep } from './keep-writes.ts';
import { usable } from './original.ts';

type Kept = Pick<MediaGetResponse, 'id' | 'original' | 'kept' | 'clearsOn' | 'clearingPaused'>;

const isNamed = ({ kept, clearsOn }: Kept) => kept || clearsOn !== null;

interface KeepNoteProps {
  readonly id: string;
  readonly asset: Kept;
  // What to say while neither is so. Without it nothing shows then.
  readonly otherwise?: string | undefined;
  readonly className?: string;
}

// When the file of a published video is deleted, or that a person keeps it.
export function KeepNote({ id, asset, otherwise, className }: KeepNoteProps) {
  const day = useClearingDay();
  const { kept, clearsOn, clearingPaused } = asset;
  const goes = (on: string) =>
    clearingPaused ? m.video_clears_paused() : m.video_clears_on({ date: day(on) });
  const text = kept ? m.video_kept() : clearsOn === null ? otherwise : goes(clearsOn);
  if (text === undefined) return null;
  return (
    <span id={id} role="status" className={className}>
      {text}
    </span>
  );
}

interface KeepButtonProps {
  readonly workspaceId: string;
  readonly asset: Kept;
  readonly describedBy: string;
  // Also without a day, for example while deleting is off or paused after a restore.
  readonly anytime?: boolean;
  readonly variant?: 'outline' | 'link';
  readonly className?: string;
}

// Right after "Don't keep" the server knows no day yet. The button stays all the same, so a slip can be taken back.
export function KeepButton(props: KeepButtonProps) {
  const {
    workspaceId,
    asset,
    describedBy,
    anytime = false,
    variant = 'outline',
    className,
  } = props;
  const { keep, unkeep } = useKeep(workspaceId);
  const [used, setUsed] = useState(false);
  const pending = keep.isPending || unkeep.isPending;
  const { busy, press } = useOnePress(asset.kept ? 'unkeep' : 'keep', pending);
  if (!usable(asset.original) || !(anytime || used || isNamed(asset))) return null;
  const write = asset.kept ? unkeep : keep;
  return (
    <Button
      ref={handFocusOn}
      type="button"
      size="sm"
      variant={variant}
      aria-describedby={describedBy}
      aria-disabled={busy}
      className={cn('aria-disabled:opacity-50', className)}
      onKeyDown={ignoreHeldEnter}
      onClick={() =>
        press(() => {
          setUsed(true);
          write.mutate(asset.id);
        })
      }
    >
      {asset.kept ? m.video_unkeep() : m.video_keep()}
    </Button>
  );
}
