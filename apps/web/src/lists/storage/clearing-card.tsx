import { SettingsCard, SettingsRow, Switch } from '@kronaut/ui';
import { useEffect, useRef, useState } from 'react';
import { stepOf } from '../../base/api/write-failure.ts';
import { useOnePress } from '../../base/ui/one-press.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { type Clearing, DAYS_FILLED_IN, useChangeDays } from './clearing.ts';
import { DaysForm } from './days-form.tsx';
import { type Numbers, TurnOnDialog } from './turn-on-dialog.tsx';

const NONE = { count: 0, bytes: 0 };

// Enter twice, or held down, on "Not now": the switch has the focus by then.
const SAME_PRESS_MS = 400;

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
  const asking = typed !== null;
  const { busy, press } = useOnePress(days === null ? 'ask' : 'turn off', change.isPending);
  const left = useOnePress(asking ? 'answer' : 'ask', false, SAME_PRESS_MS);
  const control = useRef<HTMLButtonElement>(null);
  // The question and the password take turns, so neither knows where the focus was before the first of them.
  useEffect(() => {
    if (!asking) return undefined;
    return () => control.current?.focus();
  }, [asking]);
  // Turned on, here or by someone else: the question is answered, and doesn't come back once it is off again.
  if (days !== null && typed !== null) setTyped(null);
  const flip = (on: boolean) => {
    change.reset();
    if (!on) return change.mutate(null);
    onAsk();
    setTyped(DAYS_FILLED_IN);
  };
  return {
    typed,
    change,
    control,
    busy,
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
    toggle: (on: boolean) => press(() => left.press(() => flip(on))),
  };
}

export function ClearingCard({ workspaceId, clearing, numbers, onAsk }: ClearingCardProps) {
  const { clearAfterDays: days } = clearing;
  const question = useQuestion(workspaceId, days, onAsk);
  const { typed, change, control, busy, type, close, toggle } = question;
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
            aria-disabled={busy}
            onCheckedChange={toggle}
          />
        )}
      </SettingsRow>
      {days === null ? null : (
        <DaysForm
          days={days}
          waiting={clearing.needsConfirmation ? NONE : clearing.clearable}
          publishingPaused={clearing.publishingPaused}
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
          clearing={clearing}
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
