import { Button, Modal, TextField } from '@kronaut/ui';
import { useId, useState } from 'react';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useShownAmount } from './amount.ts';
import { type Amount, DAYS_MAX, daysOf } from './clearing.ts';

interface TurnOnDialogProps {
  readonly clearable: Amount;
  readonly typed: string;
  readonly pending: boolean;
  readonly problem: string | null;
  onType(typed: string): void;
  onConfirm(days: number): void;
  onClose(): void;
}

function Consequences({ id, clearable }: { readonly id: string; readonly clearable: Amount }) {
  const shown = useShownAmount();
  return (
    <ul id={id} className="flex list-disc flex-col gap-2 pl-5 text-sm">
      <li className="font-medium">
        <span role="status">
          {clearable.count === 0
            ? workspaceText.storage_on_now_none()
            : workspaceText.storage_on_now(shown(clearable))}
        </span>
      </li>
      <li>{workspaceText.storage_on_gone()}</li>
      <li>{workspaceText.storage_on_stays()}</li>
      <li>{workspaceText.storage_on_wait()}</li>
    </ul>
  );
}

export function TurnOnDialog(props: TurnOnDialogProps) {
  const { clearable, typed, pending, problem, onType, onConfirm, onClose } = props;
  const [tried, setTried] = useState(false);
  const id = useId();
  const days = daysOf(typed);
  const wrong = tried && days === null;
  return (
    <Modal labelledBy={`${id}-title`} describedBy={`${id}-body`} onCancel={onClose}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (days !== null && !pending) onConfirm(days);
        }}
      >
        <h2 id={`${id}-title`} className="font-medium text-lg">
          {workspaceText.storage_on_title()}
        </h2>
        <Consequences id={`${id}-body`} clearable={clearable} />
        <TextField
          type="number"
          min={1}
          max={DAYS_MAX}
          step={1}
          label={workspaceText.storage_days()}
          hint={workspaceText.storage_days_hint({ max: DAYS_MAX })}
          error={wrong ? workspaceText.storage_days_wrong({ max: DAYS_MAX }) : undefined}
          value={typed}
          onValueChange={onType}
        />
        {problem === null ? null : (
          <p role="alert" className="text-destructive text-sm">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {workspaceText.storage_on_cancel()}
          </Button>
          <Button
            type="submit"
            aria-disabled={pending}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            {workspaceText.storage_on_confirm()}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
