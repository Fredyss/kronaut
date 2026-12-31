import { Button, ConfirmDelete } from '@kronaut/ui';
import { useState } from 'react';
import { useBytesFormat } from '../../base/locale/bytes-format.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { useDownload } from './download.ts';
import type { WorkspaceExport } from './exports.ts';
import { useDeleteExport } from './writes.ts';

const STATE: Readonly<Record<WorkspaceExport['state'], () => string>> = {
  queued: () => workspaceText.workspace_data_being_made(),
  running: () => workspaceText.workspace_data_being_made(),
  ready: () => workspaceText.workspace_data_ready(),
  failed: () => workspaceText.workspace_data_failed(),
  expired: () => workspaceText.workspace_data_expired(),
};

const FAILURE: Readonly<Record<NonNullable<WorkspaceExport['error']>, () => string>> = {
  internal: () => workspaceText.workspace_data_failed_internal(),
  no_space: () => workspaceText.workspace_data_failed_no_space(),
  timed_out: () => workspaceText.workspace_data_failed_timed_out(),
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
          {workspaceText.workspace_data_until({
            size: size(item.bytes),
            when: when(item.expiresAt),
          })}
        </span>
      ) : null}
      {item.error === null ? null : <span>{FAILURE[item.error]()}</span>}
      <span className="text-muted-foreground">
        {item.requestedBy === null
          ? workspaceText.workspace_data_asked({ when: started })
          : workspaceText.workspace_data_asked_by({ who: item.requestedBy, when: started })}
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
          {workspaceText.workspace_data_download()}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen('delete')}>
          {workspaceText.workspace_data_delete()}
        </Button>
      </div>
      {open === 'download' ? (
        <Confirmed
          body={workspaceText.workspace_data_password()}
          onConfirmed={() => {
            close();
            void download(item.id);
          }}
          onClose={close}
        />
      ) : null}
      {open === 'delete' ? (
        <ConfirmDelete
          title={workspaceText.workspace_data_delete_title()}
          body={workspaceText.workspace_data_delete_body()}
          keepLabel={workspaceText.workspace_data_keep()}
          confirmLabel={workspaceText.workspace_data_delete()}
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
          {workspaceText.workspace_data_retry()}
        </Button>
      ) : null}
    </li>
  );
}
