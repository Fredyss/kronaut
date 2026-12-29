import { Button, ConfirmDialog, SettingsCard } from '@kronaut/ui';
import { useState } from 'react';
import type { Me } from '../../base/api/me.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from './confirmed.tsx';
import { type Undone, useUndoDeletion } from './deletion-writes.ts';

type ClosedWorkspace = Me['closedWorkspaces'][number];
type Reopened = Undone & Pick<ClosedWorkspace, 'id' | 'name'>;

interface RowProps {
  readonly workspace: ClosedWorkspace;
  onUndone(reopened: Reopened): void;
}

function ClosedRow({ workspace, onUndone }: RowProps) {
  const { id, name, deleteAfter } = workspace;
  const [open, setOpen] = useState(false);
  const when = useFormat(null);
  const undo = useUndoDeletion(id, (undone) => onUndone({ id, name, ...undone }));
  const close = () => {
    setOpen(false);
    undo.reset();
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="break-words font-medium">{name}</span>
        <span className="text-muted-foreground">
          {workspaceText.workspace_closed_until({ when: when(deleteAfter) })}
        </span>
      </div>
      {open ? null : (
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
          {workspaceText.workspace_closed_undo()}
        </Button>
      )}
      {open ? (
        <ConfirmDialog
          title={workspaceText.workspace_closed_undo_title({ name })}
          body={workspaceText.workspace_closed_undo_body()}
          keepLabel={workspaceText.workspace_closed_keep()}
          confirmLabel={workspaceText.workspace_closed_undo_confirm()}
          pending={undo.isPending}
          onCancel={close}
          onConfirm={() => undo.mutate()}
        />
      ) : null}
      {undo.problem === null ? null : (
        <p role="alert" className="basis-full text-destructive">
          {undo.problem}
        </p>
      )}
      {undo.asksPassword ? (
        <Confirmed
          body={workspaceText.workspace_closed_password()}
          onConfirmed={() => undo.mutate()}
          onClose={close}
        />
      ) : null}
    </li>
  );
}

function ReopenedNote({ reopened }: { readonly reopened: Reopened }) {
  const { name, canceledPosts, evergreenPosts } = reopened;
  return (
    <li className="flex flex-col gap-1 px-6 py-4 text-sm">
      <span className="break-words font-medium">
        {workspaceText.workspace_closed_undone({ name })}
      </span>
      {canceledPosts === 0 ? null : (
        <span>{workspaceText.workspace_closed_canceled({ count: canceledPosts })}</span>
      )}
      {evergreenPosts === 0 ? null : (
        <span>{workspaceText.workspace_closed_evergreen({ count: evergreenPosts })}</span>
      )}
    </li>
  );
}

export function ClosedWorkspaces({ closed }: { readonly closed: readonly ClosedWorkspace[] }) {
  const [reopened, setReopened] = useState<readonly Reopened[]>([]);
  const waiting = closed.filter(({ id }) => !reopened.some((one) => one.id === id));
  if (waiting.length === 0 && reopened.length === 0) return null;
  return (
    <SettingsCard title={workspaceText.workspace_closed_title()}>
      <ul className="flex flex-col divide-y" aria-live="polite">
        {reopened.map((one) => (
          <ReopenedNote key={one.id} reopened={one} />
        ))}
        {waiting.map((workspace) => (
          <ClosedRow
            key={workspace.id}
            workspace={workspace}
            onUndone={(one) => setReopened((now) => [...now, one])}
          />
        ))}
      </ul>
    </SettingsCard>
  );
}
