import { Button, ConfirmDelete } from '@kronaut/ui';
import { useState } from 'react';
import { useFormat } from '../../base/locale/format.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { useBytesFormat } from './bytes-format.ts';
import { useDownload } from './download.ts';
import type { WorkspaceExport } from './exports.ts';
import { useDeleteExport } from './writes.ts';

const STATE: Readonly<Record<WorkspaceExport['state'], () => string>> = {
  queued: () => settingsText.settings_workspace_data_being_made(),
  running: () => settingsText.settings_workspace_data_being_made(),
  ready: () => settingsText.settings_workspace_data_ready(),
  failed: () => settingsText.settings_workspace_data_failed(),
  expired: () => settingsText.settings_workspace_data_expired(),
};

const FAILURE: Readonly<Record<NonNullable<WorkspaceExport['error']>, () => string>> = {
  internal: () => settingsText.settings_workspace_data_failed_internal(),
  no_space: () => settingsText.settings_workspace_data_failed_no_space(),
  timed_out: () => settingsText.settings_workspace_data_failed_timed_out(),
};

function Details({ item }: { readonly item: WorkspaceExport }) {
  const when = useFormat(null);
  const size = useBytesFormat();
  const started = when(item.createdAt);
  return (
    <div className="flex min-w-0 flex-col gap-0.5 text-sm">
      <span className="font-medium">{STATE[item.state]()}</span>
      {item.state === 'ready' && item.bytes !== null && item.expiresAt !== null ? (
        <span className="text-muted-foreground">
          {settingsText.settings_workspace_data_until({
            size: size(item.bytes),
            when: when(item.expiresAt),
          })}
        </span>
      ) : null}
      {item.error === null ? null : <span>{FAILURE[item.error]()}</span>}
      <span className="text-muted-foreground">
        {item.requestedBy === null
          ? settingsText.settings_workspace_data_asked({ when: started })
          : settingsText.settings_workspace_data_asked_by({ who: item.requestedBy, when: started })}
      </span>
    </div>
  );
}

interface ExportRowProps {
  readonly workspaceId: string;
  readonly item: WorkspaceExport;
  readonly onRetry: (() => void) | null;
}

function ReadyActions({ workspaceId, item }: Omit<ExportRowProps, 'onRetry'>) {
  const download = useDownload(workspaceId);
  const remove = useDeleteExport(workspaceId);
  const [open, setOpen] = useState<'download' | 'delete' | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen('download')}>
          {settingsText.settings_workspace_data_download()}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen('delete')}>
          {settingsText.settings_workspace_data_delete()}
        </Button>
      </div>
      {open === 'download' ? (
        <Confirmed
          body={settingsText.settings_workspace_data_password()}
          onConfirmed={() => {
            close();
            void download(item.id);
          }}
          onClose={close}
        />
      ) : null}
      {open === 'delete' ? (
        <ConfirmDelete
          title={settingsText.settings_workspace_data_delete_title()}
          body={settingsText.settings_workspace_data_delete_body()}
          keepLabel={settingsText.settings_workspace_data_keep()}
          confirmLabel={settingsText.settings_workspace_data_delete()}
          pending={remove.isPending}
          onCancel={close}
          onConfirm={() => remove.mutate(item.id, { onSettled: close })}
        />
      ) : null}
    </>
  );
}

export function ExportRow({ workspaceId, item, onRetry }: ExportRowProps) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-6 py-4">
      <Details item={item} />
      {item.state === 'ready' ? <ReadyActions workspaceId={workspaceId} item={item} /> : null}
      {item.state === 'failed' && onRetry !== null ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          {settingsText.settings_workspace_data_retry()}
        </Button>
      ) : null}
    </li>
  );
}
