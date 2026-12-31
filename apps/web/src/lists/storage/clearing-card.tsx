import { SettingsCard, SettingsRow, Switch } from '@kronaut/ui';
import { useEffect, useRef, useState } from 'react';
import { stepOf } from '../../base/api/write-failure.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { type Clearing, DAYS_FILLED_IN, useChangeDays } from './clearing.ts';
import { DaysForm } from './days-form.tsx';
import { type Numbers, TurnOnDialog } from './turn-on-dialog.tsx';

const NONE = { count: 0, bytes: 0 };

interface ClearingCardProps {
  readonly workspaceId: string;
  readonly clearing: Clearing;
  readonly numbers: Numbers;
  // Reads the numbers again, so nobody decides on old ones.
  onAsk(): void;
}

// Turning it on asks first: the days a person types, and the password when the server wants it.
function useQuestion(workspaceId: string, days: number | null, onAsk: () => void) {
  const [typed, setTyped] = useState<string | null>(null);
  const change = useChangeDays(workspaceId);
  const control = useRef<HTMLButtonElement>(null);
  const asking = typed !== null;
  // The question and the password take turns, so neither knows where the focus was before the first of them.
  useEffect(() => {
    if (!asking) return undefined;
    return () => control.current?.focus();
  }, [asking]);
  // Turned on, here or by someone else: the question is answered, and doesn't come back once it is off again.
  if (days !== null && typed !== null) setTyped(null);
  return {
    typed,
    change,
    control,
    type(next: string) {
      setTyped(next);
      if (change.isError) change.reset();
    },
    // An answer that is on its way can't be taken back, so the question stays until it is there.
    close() {
      if (change.isPending) return;
      setTyped(null);
      change.reset();
    },
    toggle(on: boolean) {
      if (change.isPending) return;
      change.reset();
      if (!on) return change.mutate(null);
      onAsk();
      setTyped(DAYS_FILLED_IN);
    },
  };
}

export function ClearingCard({ workspaceId, clearing, numbers, onAsk }: ClearingCardProps) {
  const { clearAfterDays: days } = clearing;
  const { typed, change, control, type, close, toggle } = useQuestion(workspaceId, days, onAsk);
  const { problem, asksPassword } = stepOf(change.error, {});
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
            onCheckedChange={toggle}
          />
        )}
      </SettingsRow>
      {days === null ? null : (
        <DaysForm
          days={days}
          waiting={clearing.needsConfirmation ? NONE : clearing.clearable}
          pending={change.isPending}
          onSave={change.mutate}
        />
      )}
      {problem === null || typed !== null ? null : (
        <p role="alert" className="px-6 py-3 text-destructive text-sm">
          {problem}
        </p>
      )}
      {typed === null || asksPassword ? null : (
        <TurnOnDialog
          clearable={clearing.clearable}
          numbers={numbers}
          typed={typed}
          pending={change.isPending}
          problem={problem}
          onType={type}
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
