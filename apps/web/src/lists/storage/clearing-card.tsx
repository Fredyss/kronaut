import { Button, SettingsCard, SettingsRow, Switch, TextField } from '@kronaut/ui';
import { useEffect, useRef, useState } from 'react';
import { stepOf } from '../../base/api/write-failure.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { type Clearing, DAYS_FILLED_IN, DAYS_MAX, daysOf, useChangeDays } from './clearing.ts';
import { TurnOnDialog } from './turn-on-dialog.tsx';

interface DaysFormProps {
  readonly days: number;
  readonly pending: boolean;
  onSave(days: number): void;
}

function DaysForm({ days, pending, onSave }: DaysFormProps) {
  const [saved, setSaved] = useState(days);
  const [typed, setTyped] = useState(String(days));
  const [tried, setTried] = useState(false);
  // Saved here or by someone else. The form stays, so the focus stays in it.
  if (saved !== days) {
    setSaved(days);
    setTyped(String(days));
    setTried(false);
  }
  const next = daysOf(typed);
  const idle = pending || next === days;
  const hints = [
    workspaceText.storage_days_hint({ max: DAYS_MAX }),
    workspaceText.storage_days_change(),
  ];
  return (
    <form
      noValidate
      className="flex flex-col items-start gap-3 px-6 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (next !== null && !idle) onSave(next);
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
        onValueChange={setTyped}
      />
      <Button
        type="submit"
        size="sm"
        aria-disabled={idle}
        className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
      >
        {workspaceText.storage_days_save()}
      </Button>
    </form>
  );
}

interface ClearingCardProps {
  readonly workspaceId: string;
  readonly clearing: Clearing;
  // Reads the numbers again, so nobody decides on old ones.
  onAsk(): void;
}

export function ClearingCard({ workspaceId, clearing, onAsk }: ClearingCardProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const change = useChangeDays(workspaceId);
  const { problem, asksPassword } = stepOf(change.error, {});
  const control = useRef<HTMLButtonElement>(null);
  const asking = typed !== null;
  // The question and the password take turns, so neither knows where the focus was before the first of them.
  useEffect(() => {
    if (!asking) return undefined;
    return () => control.current?.focus();
  }, [asking]);
  const { clearAfterDays: days } = clearing;
  // Turned on, here or by someone else: the question is answered, and doesn't come back once it is off again.
  if (days !== null && typed !== null) setTyped(null);
  const close = () => {
    setTyped(null);
    change.reset();
  };
  const toggle = (on: boolean) => {
    change.reset();
    if (!on) return change.mutate(null);
    onAsk();
    setTyped(DAYS_FILLED_IN);
  };
  return (
    <SettingsCard title={workspaceText.storage_clearing_title()}>
      <SettingsRow
        label={workspaceText.storage_clearing_switch()}
        description={workspaceText.storage_clearing_hint()}
      >
        {(ids) => (
          <Switch
            {...ids}
            ref={control}
            checked={days !== null}
            aria-disabled={change.isPending}
            onCheckedChange={(on) => {
              if (!change.isPending) toggle(on);
            }}
          />
        )}
      </SettingsRow>
      {days === null ? null : (
        <DaysForm days={days} pending={change.isPending} onSave={change.mutate} />
      )}
      {problem === null || typed !== null ? null : (
        <p role="alert" className="px-6 py-3 text-destructive text-sm">
          {problem}
        </p>
      )}
      {typed === null || asksPassword ? null : (
        <TurnOnDialog
          clearable={clearing.clearable}
          typed={typed}
          pending={change.isPending}
          problem={problem}
          onType={(next) => {
            setTyped(next);
            if (change.isError) change.reset();
          }}
          onConfirm={change.mutate}
          onClose={close}
        />
      )}
      {asksPassword ? (
        <Confirmed
          body={workspaceText.storage_password()}
          onConfirmed={change.retry}
          onClose={() => change.reset()}
        />
      ) : null}
    </SettingsCard>
  );
}
