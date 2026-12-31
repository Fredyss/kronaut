import { Button, Modal, TextField } from '@kronaut/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useShownAmount } from './amount.ts';
import { type Clearing, DAYS_MAX, daysOf } from './clearing.ts';

// Whether the numbers were read for this question.
export type Numbers = 'read' | 'reading' | 'unread';

interface NowProps {
  readonly clearing: Clearing;
  readonly numbers: Numbers;
}

interface TurnOnDialogProps extends NowProps {
  readonly typed: string;
  readonly pending: boolean;
  readonly problem: string | null;
  onType(typed: string): void;
  onConfirm(days: number): void;
  onClose(): void;
}

function useNow({ clearing: { clearable }, numbers }: NowProps): string {
  const shown = useShownAmount();
  if (numbers === 'reading') return workspaceText.storage_on_now_reading();
  if (numbers === 'unread') return workspaceText.storage_on_now_unread();
  if (clearable.count === 0) return workspaceText.storage_on_now_none();
  return workspaceText.storage_on_now(shown(clearable));
}

function Consequences({ id, ...now }: NowProps & { readonly id: string }) {
  const wait = now.clearing.publishingPaused
    ? workspaceText.storage_on_wait_paused()
    : workspaceText.storage_on_wait();
  return (
    <ul id={id} className="flex list-disc flex-col gap-2 pl-5 text-sm">
      <li className="font-medium">
        <span role="status">{useNow(now)}</span>
      </li>
      <li>{workspaceText.storage_on_gone()}</li>
      <li>{workspaceText.storage_on_stays()}</li>
      <li>{wait}</li>
    </ul>
  );
}

export function TurnOnDialog(props: TurnOnDialogProps) {
  const { clearing, numbers, typed, pending, problem, onType, onConfirm, onClose } = props;
  const [tried, setTried] = useState(false);
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  // Not in the field for the days: there a second Enter would answer a question that nobody has read.
  useEffect(() => title.current?.focus(), []);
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
        <h2
          ref={title}
          id={`${id}-title`}
          tabIndex={-1}
          className="font-medium text-lg outline-none"
        >
          {workspaceText.storage_on_title()}
        </h2>
        <Consequences id={`${id}-body`} clearing={clearing} numbers={numbers} />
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
          <Button
            type="button"
            variant="ghost"
            aria-disabled={pending}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
            onClick={onClose}
          >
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
