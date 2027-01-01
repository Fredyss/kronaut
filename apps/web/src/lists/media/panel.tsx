import { Button, trapTab } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { type RefObject, useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as mediaText } from '../../i18n/media.ts';
import { DownloadButton } from '../../records/media/download-button.tsx';
import { KeepButton, KeepNote } from '../../records/media/keep.tsx';
import { usable } from '../../records/media/original.ts';
import { kindLabel } from './format.ts';
import { AiLabel, AltTextForm, Details, Usage } from './panel-sections.tsx';
import type { OpenAsset } from './queries.ts';
import { Preview } from './tile.tsx';
import { type AssetActions, useAssetActions } from './use-asset-actions.ts';

interface PanelProps {
  readonly workspaceId: string;
  readonly asset: OpenAsset;
  readonly canDraft: boolean;
  readonly onMakeAgain: (() => void) | null;
  onClose(): void;
}

function DeleteSection({ asset, actions }: { asset: OpenAsset; actions: AssetActions }) {
  const [confirming, setConfirming] = useState(false);
  if (asset.usageCount === null) return null;
  if (asset.usageCount > 0) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="outline" disabled>
          {mediaText.media_delete()}
        </Button>
        <span className="text-muted-foreground text-sm">
          {mediaText.media_in_use({ count: asset.usageCount })}
        </span>
      </div>
    );
  }
  if (!confirming) {
    return (
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setConfirming(true)}
      >
        {mediaText.media_delete()}
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-destructive/40 p-3 text-sm">
      <p>{mediaText.media_delete_body()}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={actions.remove.isPending}
          onClick={() => actions.remove.mutate()}
        >
          {mediaText.media_delete_confirm()}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </div>
  );
}

function useDialogFocus(panel: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const around = panel.current?.parentElement?.closest<HTMLElement>('[tabindex="-1"]');
    panel.current?.focus();
    // A link on another page is gone by now, and so is the tile of a deleted file.
    return () => {
      const back = opener !== document.body && opener?.isConnected === true ? opener : around;
      back?.focus();
    };
  }, [panel]);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
}

interface UseAssetProps
  extends Pick<PanelProps, 'workspaceId' | 'asset' | 'canDraft' | 'onMakeAgain'> {
  readonly altUnsaved: boolean;
}

// For any stored video, also before a day is set or while there is none.
function keepHint(asset: OpenAsset, canDraft: boolean): string | undefined {
  const keepable = canDraft && asset.kind === 'video' && asset.original === 'stored';
  return keepable ? mediaText.media_keep_hint() : undefined;
}

function UseAsset({ workspaceId, asset, canDraft, onMakeAgain, altUnsaved }: UseAssetProps) {
  const hintId = useId();
  const keepId = useId();
  if (asset.original === 'cleared') return <p className="text-sm">{m.video_cleared()}</p>;
  const there = usable(asset.original);
  if (!there && onMakeAgain === null) return null;
  const postable = canDraft && asset.kind === 'image' && there;
  const hint = keepHint(asset, canDraft);
  return (
    <div className="flex flex-col gap-2">
      {asset.original === 'damaged' ? (
        <p className="text-sm">{canDraft ? mediaText.media_file_damaged() : m.file_damaged()}</p>
      ) : null}
      <KeepNote id={keepId} asset={asset} otherwise={hint} className="text-sm" />
      <div className="flex flex-wrap gap-2">
        {!postable ? null : altUnsaved ? (
          <Button size="sm" disabled aria-describedby={hintId}>
            {mediaText.media_create_post()}
          </Button>
        ) : (
          <Button asChild size="sm">
            <Link to="/compose" search={{ image: asset.id }}>
              {mediaText.media_create_post()}
            </Link>
          </Button>
        )}
        {onMakeAgain === null ? null : (
          <Button size="sm" variant="outline" onClick={onMakeAgain}>
            {mediaText.media_brand_again()}
          </Button>
        )}
        {canDraft ? (
          <KeepButton
            workspaceId={workspaceId}
            asset={asset}
            describedBy={keepId}
            anytime={hint !== undefined}
          />
        ) : null}
        <DownloadButton workspaceId={workspaceId} asset={asset} />
      </div>
      {postable && altUnsaved ? (
        <p id={hintId} className="text-muted-foreground text-xs">
          {mediaText.media_create_post_unsaved()}
        </p>
      ) : null}
    </div>
  );
}

export function AssetPanel({ workspaceId, asset, canDraft, onMakeAgain, onClose }: PanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [altUnsaved, setAltUnsaved] = useState(false);
  const actions = useAssetActions(workspaceId, asset.id, onClose);
  useDialogFocus(panel, onClose);
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={trapTab}
        className="flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto border-l bg-card p-6 shadow-lg outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-semibold text-xl tracking-tight">
            {kindLabel(asset)}
          </h2>
          <Button variant="ghost" size="icon" aria-label={m.dialog_close()} onClick={onClose}>
            <Icon>
              <path d="M18 6 6 18M6 6l12 12" />
            </Icon>
          </Button>
        </div>
        <div className="flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
          <Preview asset={asset} iconClassName="size-12" alt={asset.altText ?? ''} whole />
        </div>
        <UseAsset
          workspaceId={workspaceId}
          asset={asset}
          canDraft={canDraft}
          onMakeAgain={onMakeAgain}
          altUnsaved={altUnsaved}
        />
        <Details asset={asset} />
        <AltTextForm asset={asset} actions={actions} onUnsaved={setAltUnsaved} />
        <AiLabel asset={asset} actions={actions} />
        <Usage workspaceId={workspaceId} mediaId={asset.id} />
        <DeleteSection asset={asset} actions={actions} />
      </div>
    </div>
  );
}
