import type { MediaGetResponse } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { m } from '../../base/locale/i18n.ts';
import { useClearingDay } from './clearing-day.ts';
import { useKeep } from './keep-writes.ts';

type Kept = Pick<MediaGetResponse, 'id' | 'kept' | 'clearsOn'>;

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
    <span id={id} className={className}>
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

export function KeepButton(props: KeepButtonProps) {
  const { workspaceId, asset, describedBy, variant = 'outline', className } = props;
  const { keep, unkeep } = useKeep(workspaceId);
  if (!isNamed(asset)) return null;
  const write = asset.kept ? unkeep : keep;
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      aria-describedby={describedBy}
      className={className}
      disabled={keep.isPending || unkeep.isPending}
      onClick={() => write.mutate(asset.id)}
    >
      {asset.kept ? m.video_unkeep() : m.video_keep()}
    </Button>
  );
}
