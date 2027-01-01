import { Button } from '@kronaut/ui';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import { type CoverChannels, CoverField } from './cover/cover-field.tsx';
import { MAX_ALT_TEXT } from './media.ts';
import { AiField, AltField } from './media-fields.tsx';
import type { VideoSlot } from './use-media.ts';
import { goneFile, isMarked, type VideoEntry, type VideoPhase } from './use-video.ts';
import { formatDuration, rejectionText } from './video-text.ts';

function PhaseStatus({
  phase,
  disabled,
  onRetry,
}: {
  readonly phase: VideoPhase;
  readonly disabled: boolean;
  readonly onRetry: () => void;
}) {
  const { locale } = useLocale();
  if (phase.kind === 'uploading') {
    const share = phase.total === 0 ? 0 : phase.sent / phase.total;
    const percent = new Intl.NumberFormat(locale, { style: 'percent' }).format(share);
    return (
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        <progress
          value={phase.sent}
          max={phase.total}
          aria-label={composeText.compose_video_progress()}
          className="h-1.5 w-40 accent-primary"
        />
        <span>{composeText.compose_video_uploading({ percent })}</span>
      </div>
    );
  }
  if (phase.kind === 'processing') {
    return (
      <p className="text-muted-foreground text-xs">{composeText.compose_video_processing()}</p>
    );
  }
  if (phase.kind === 'ready') {
    const { durationMs } = phase.asset;
    return (
      <p className="text-muted-foreground text-xs">
        {durationMs === null
          ? composeText.compose_video_ready()
          : composeText.compose_video_ready_duration({
              duration: formatDuration(durationMs, locale),
            })}
      </p>
    );
  }
  if (phase.kind === 'rejected') {
    return (
      <p role="alert" className="text-destructive text-xs">
        {rejectionText(phase.reason, locale)}
      </p>
    );
  }
  return (
    <div role="alert" className="flex items-center gap-2 text-destructive text-xs">
      <span>{m.compose_video_error()}</span>
      <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onRetry}>
        {composeText.compose_video_retry()}
      </Button>
    </div>
  );
}

function AiFailed({ disabled, onRetry }: { readonly disabled: boolean; onRetry(): void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-destructive text-sm">
      {m.compose_video_ai_failed()}
      <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onRetry}>
        {composeText.compose_video_retry()}
      </Button>
    </div>
  );
}

function PutBack({ entry }: { readonly entry: VideoEntry }) {
  const { phase, replaces } = entry;
  if (replaces === null || phase.kind !== 'ready') return null;
  return (
    <p role="status" className="text-sm">
      {phase.asset.id === replaces
        ? composeText.compose_video_back()
        : composeText.compose_video_other()}
    </p>
  );
}

// A moment is only taken out of the video with the next save, so without the file not even a draft can be saved.
const GONE = {
  cleared: {
    draft: () => composeText.compose_video_cleared(),
    moment: () => composeText.compose_video_cleared_moment(),
  },
  damaged: {
    draft: () => composeText.compose_video_damaged(),
    moment: () => composeText.compose_video_damaged_moment(),
  },
};

interface GoneProps {
  readonly why: keyof typeof GONE;
  readonly moment: boolean;
  readonly disabled: boolean;
  onAdd(): void;
}

function Gone({ why, moment, disabled, onAdd }: GoneProps) {
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      <p>{GONE[why][moment ? 'moment' : 'draft']()}</p>
      <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onAdd}>
        {composeText.compose_video_again()}
      </Button>
    </div>
  );
}

interface VideoDetailsProps {
  readonly workspaceId: string;
  readonly coverChannels: CoverChannels;
  readonly video: VideoSlot;
  readonly name: string;
  readonly disabled: boolean;
  onAdd(): void;
  onRemove(): void;
}

export function VideoDetails(props: VideoDetailsProps) {
  const { workspaceId, coverChannels, video, name, disabled, onAdd, onRemove } = props;
  const { entry } = video;
  const marked = isMarked(entry);
  const why = goneFile(entry);
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-secondary p-4">
      <div className="flex flex-col gap-1.5">
        <p className="break-all font-medium text-sm">{name}</p>
        {why === null ? (
          <>
            <PhaseStatus phase={entry.phase} disabled={disabled} onRetry={video.retry} />
            <PutBack entry={entry} />
          </>
        ) : (
          <Gone
            why={why}
            moment={video.cover.cover?.kind === 'moment'}
            disabled={disabled}
            onAdd={onAdd}
          />
        )}
      </div>
      <AltField
        label={composeText.compose_video_alt_label()}
        hint={composeText.compose_video_alt_hint({ count: MAX_ALT_TEXT })}
        value={video.altText}
        disabled={disabled}
        onChange={video.setAlt}
      />
      <CoverField
        workspaceId={workspaceId}
        video={video}
        channels={coverChannels}
        disabled={disabled}
      />
      <AiField
        label={composeText.compose_video_ai_label()}
        hint={
          marked ? composeText.compose_video_ai_marked() : composeText.compose_ai_generated_hint()
        }
        checked={marked || entry.aiGenerated}
        disabled={disabled || marked || entry.file === null}
        onChange={video.setAi}
      />
      {entry.aiFailed && !marked ? (
        <AiFailed disabled={disabled} onRetry={() => video.setAi(true)} />
      ) : null}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="-mr-2.5 -mb-1.5 self-end"
        disabled={disabled}
        onClick={onRemove}
      >
        {m.compose_image_remove()}
      </Button>
    </div>
  );
}
