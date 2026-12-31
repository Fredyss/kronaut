import type { MediaGetResponse } from '@kronaut/sdk';
import { Button, cn } from '@kronaut/ui';
import { useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { useClearingDay } from './clearing-day.ts';
import { handFocusOn } from './hand-focus-on.ts';
import { useKeep } from './keep-writes.ts';
import { usable } from './original.ts';

type Kept = Pick<MediaGetResponse, 'id' | 'original' | 'kept' | 'clearsOn'>;

const isNamed = ({ kept, clearsOn }: Kept) => kept || clearsOn !== null;

interface KeepNoteProps {
  readonly id: string;
  readonly asset: Kept;
  readonly className?: string;
}

// When the file of a published video is deleted, or that a person keeps it. Nothing for any other medium.
export function KeepNote({ id, asset, className }: KeepNoteProps) {
  const day = useClearingDay();
  if (!isNamed(asset)) return null;
  const { kept, clearsOn } = asset;
  return (
    <span id={id} role="status" className={className}>
      {kept || clearsOn === null ? m.video_kept() : m.video_clears_on({ date: day(clearsOn) })}
    </span>
  );
}

interface KeepButtonProps {
  readonly workspaceId: string;
  readonly asset: Kept;
  readonly describedBy: string;
  readonly variant?: 'outline' | 'link';
  readonly className?: string;
}

// Right after "Don't keep" the server knows no day yet. The button stays all the same, so a slip can be taken back.
export function KeepButton(props: KeepButtonProps) {
  const { workspaceId, asset, describedBy, variant = 'outline', className } = props;
  const { keep, unkeep } = useKeep(workspaceId);
  const [used, setUsed] = useState(false);
  if (!usable(asset.original) || !(used || isNamed(asset))) return null;
  const write = asset.kept ? unkeep : keep;
  const pending = keep.isPending || unkeep.isPending;
  return (
    <Button
      ref={handFocusOn}
      type="button"
      size="sm"
      variant={variant}
      aria-describedby={describedBy}
      aria-disabled={pending}
      className={cn('aria-disabled:opacity-50', className)}
      onClick={() => {
        if (pending) return;
        setUsed(true);
        write.mutate(asset.id);
      }}
    >
      {asset.kept ? m.video_unkeep() : m.video_keep()}
    </Button>
  );
}
