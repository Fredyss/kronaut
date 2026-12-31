import { Button, TextField } from '@kronaut/ui';
import { useId, useState } from 'react';
import { handFocusOn } from '../../base/ui/hand-focus-on.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useShownAmount } from './amount.ts';
import { type Amount, DAYS_MAX, daysOf } from './clearing.ts';

interface DaysFormProps {
  readonly days: number;
  // The videos whose wait goes on, so fewer days reach them. None while every wait is to start again.
  readonly waiting: Amount;
  readonly publishingPaused: boolean;
  readonly pending: boolean;
  onSave(days: number): void;
}

export function DaysForm(props: DaysFormProps) {
  const { days, waiting, publishingPaused, pending, onSave } = props;
  const [saved, setSaved] = useState(days);
  const [typed, setTyped] = useState(String(days));
  const [edited, setEdited] = useState(false);
  const [tried, setTried] = useState(false);
  const shown = useShownAmount();
  const fewerId = useId();
  // Saved here or by someone else. The form stays, so the focus stays in it, and so does what was typed since.
  if (saved !== days) {
    setSaved(days);
    if (!edited) setTyped(String(days));
    setTried(false);
  }
  const next = daysOf(typed);
  const idle = pending || next === days;
  const fewer = next !== null && next < days && waiting.count > 0;
  const fewerText = publishingPaused
    ? workspaceText.storage_days_fewer_paused
    : workspaceText.storage_days_fewer;
  const hints = [
    workspaceText.storage_days_hint({ max: DAYS_MAX }),
    workspaceText.storage_days_change(),
  ];
  return (
    <form
      ref={handFocusOn}
      noValidate
      className="flex flex-col items-start gap-3 px-6 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (next === null || idle) return;
        setEdited(false);
        onSave(next);
      }}
    >
      <TextField
        type="number"
        min={1}
        max={DAYS_MAX}
        step={1}
        className="max-w-32"
        label={workspaceText.storage_days()}
        hint={hints.join(' ')}
        error={
          tried && next === null ? workspaceText.storage_days_wrong({ max: DAYS_MAX }) : undefined
        }
        value={typed}
        onValueChange={(value) => {
          setTyped(value);
          setEdited(true);
        }}
      />
      <p id={fewerId} role="status" className="font-medium text-sm empty:hidden">
        {fewer ? fewerText(shown(waiting)) : null}
      </p>
      <Button
        type="submit"
        size="sm"
        aria-disabled={idle}
        aria-describedby={fewer ? fewerId : undefined}
        className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
      >
        {workspaceText.storage_days_save()}
      </Button>
    </form>
  );
}
