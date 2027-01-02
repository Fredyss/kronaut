import { Button, Input, Label, Modal, SettingsCard, toast } from '@kronaut/ui';
import { useNavigate } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { useFormat } from '../../base/locale/format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { useDeleteWorkspace } from './deletion-writes.ts';

interface DialogProps {
  readonly workspaceName: string;
  readonly typed: string;
  readonly pending: boolean;
  readonly problem: string | null;
  readonly onExport: (() => void) | null;
  onType(typed: string): void;
  onConfirm(): void;
  onClose(): void;
}

function Consequences({ id }: { readonly id: string }) {
  return (
    <ul id={id} className="flex list-disc flex-col gap-2 pl-5 text-sm">
      <li>{workspaceText.workspace_deletion_now()}</li>
      <li>{workspaceText.workspace_deletion_posts()}</li>
      <li>{workspaceText.workspace_deletion_days()}</li>
      <li>{workspaceText.workspace_deletion_gone()}</li>
    </ul>
  );
}

function DeleteDialog(props: DialogProps) {
  const { workspaceName, typed, pending, problem, onExport, onType, onConfirm, onClose } = props;
  const id = useId();
  const filled = typed.trim() !== '';
  return (
    <Modal labelledBy={`${id}-title`} describedBy={`${id}-body`} onCancel={onClose}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (filled && !pending) onConfirm();
        }}
      >
        <h2 id={`${id}-title`} className="break-words font-medium text-lg">
          {workspaceText.workspace_deletion_dialog({ name: workspaceName })}
        </h2>
        <Consequences id={`${id}-body`} />
        {onExport === null ? null : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{workspaceText.workspace_deletion_export()}</span>
            <Button type="button" size="sm" variant="outline" onClick={onExport}>
              {workspaceText.workspace_data_make()}
            </Button>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-name`} className="wrap-anywhere">
            {workspaceText.workspace_deletion_name({ name: workspaceName })}
          </Label>
          <Input
            id={`${id}-name`}
            autoComplete="off"
            value={typed}
            aria-invalid={problem !== null}
            aria-describedby={problem === null ? undefined : `${id}-problem`}
            onChange={(event) => onType(event.currentTarget.value)}
          />
          {problem === null ? null : (
            <p id={`${id}-problem`} role="alert" className="text-destructive text-sm">
              {problem}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {workspaceText.workspace_data_keep()}
          </Button>
          <Button type="submit" variant="destructive" disabled={pending || !filled}>
            {workspaceText.workspace_deletion_open()}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface DeleteWorkspaceProps {
  readonly workspace: { readonly id: string; readonly name: string };
  readonly onExport: (() => void) | null;
}

export function DeleteWorkspace({ workspace, onExport }: DeleteWorkspaceProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const navigate = useNavigate();
  const when = useFormat(null);
  const remove = useDeleteWorkspace(workspace.id, async (deleteAfter) => {
    toast(workspaceText.workspace_deletion_done({ name: workspace.name, when: when(deleteAfter) }));
    await navigate({ to: '/settings/account' });
  });
  const close = () => {
    setTyped(null);
    remove.reset();
  };
  const start = () => remove.mutate(typed ?? '');
  return (
    <SettingsCard
      title={workspaceText.workspace_deletion_title()}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="destructive" onClick={() => setTyped('')}>
            {workspaceText.workspace_deletion_open()}
          </Button>
        </div>
      }
    >
      <p className="px-6 py-4 text-sm">{workspaceText.workspace_deletion_intro()}</p>
      {typed === null || remove.asksPassword ? null : (
        <DeleteDialog
          workspaceName={workspace.name}
          typed={typed}
          pending={remove.isPending}
          problem={remove.problem}
          onExport={
            onExport === null
              ? null
              : () => {
                  close();
                  onExport();
                }
          }
          onType={(next) => {
            setTyped(next);
            if (remove.isError) remove.reset();
          }}
          onConfirm={start}
          onClose={close}
        />
      )}
      {remove.asksPassword ? (
        <Confirmed
          body={workspaceText.workspace_deletion_password()}
          onConfirmed={start}
          onClose={() => remove.reset()}
        />
      ) : null}
    </SettingsCard>
  );
}
