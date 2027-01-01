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
  // Nothing was saved, because the setting had been changed meanwhile.
  readonly refused: boolean;
  onSave(days: number): void;
}

// The form stays when the setting changes, so the focus stays in it, and so do other days that somebody typed. Only
// what was refused goes, or a second Enter would save it without a look at the setting.
function useTypedDays(days: number, refused: boolean) {
  const [seen, setSeen] = useState({ days, refused });
  const [typed, setTyped] = useState(String(days));
  // The setting that the typed days are to replace. Null while the field shows the setting.
  const [over, setOver] = useState<number | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const next = daysOf(typed);
  if (seen.days !== days || seen.refused !== refused) {
    setSeen({ days, refused });
    const isRefused = refused && !seen.refused && next === sent;
    if (over === null || isRefused || next === days) {
      setTyped(String(days));
      setOver(null);
    }
  }
  return {
    typed,
    next,
    wrong: tried && next === null,
    isOther: over !== null && over !== days,
    type(value: string) {
      setTyped(value);
      setOver(daysOf(value) === days ? null : (over ?? days));
    },
    submit() {
      setTried(next === null);
      setSent(next);
    },
  };
}

export function DaysForm(props: DaysFormProps) {
  const { days, waiting, publishingPaused, pending, refused, onSave } = props;
  const field = useTypedDays(days, refused);
  const { typed, next } = field;
  const shown = useShownAmount();
  const fewerId = useId();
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
        if (idle) return;
        field.submit();
        if (next !== null) onSave(next);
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
        error={field.wrong ? workspaceText.storage_days_wrong({ max: DAYS_MAX }) : undefined}
        value={typed}
        onValueChange={field.type}
      />
      <p role="status" className="font-medium text-sm empty:hidden">
        {field.isOther ? workspaceText.storage_days_now({ count: days }) : null}
      </p>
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
