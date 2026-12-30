import { Button } from '@kronaut/ui';
import { m } from '../../i18n/account.ts';
import { browserHasPasskeys } from '../../records/auth/passkey-support.ts';
import { usePasskeys } from './passkey-requests.ts';

export type Kind = 'passkey' | 'app';

interface PasskeyPlace {
  // Null when nothing is known that stands against making a passkey here.
  readonly why: string | null;
  readonly isChecking: boolean;
}

export function usePasskeyPlace(): PasskeyPlace {
  const { data, failureCount, errorUpdateCount } = usePasskeys();
  if (!browserHasPasskeys()) return { why: m.factor_no_browser(), isChecking: false };
  // After a failure the page goes on, also while it asks again: the server still refuses with the right reason.
  const isChecking = data === undefined && failureCount + errorUpdateCount === 0;
  return { why: data?.host === null ? m.factor_no_host() : null, isChecking };
}

export function nextStep(
  add: Kind | undefined,
  { why, isChecking }: PasskeyPlace,
): 'wait' | 'choose' | Kind {
  if (add !== 'passkey') return add ?? 'choose';
  if (isChecking) return 'wait';
  return why === null ? 'passkey' : 'choose';
}

interface OptionProps {
  readonly label: string;
  readonly hint: string;
  readonly disabled?: boolean;
  onPick(): void;
}

function Option({ label, hint, disabled = false, onPick }: OptionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className="flex flex-col gap-1 rounded-lg border px-4 py-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
    >
      <span className="font-medium text-sm">{label}</span>
      <span className="text-muted-foreground text-sm">{hint}</span>
    </button>
  );
}

export function LaterButton({ onLeave }: { onLeave(): void }) {
  return (
    <Button type="button" variant="ghost" onClick={onLeave}>
      {m.factor_later()}
    </Button>
  );
}

export function ChooseStep({ onPick, onLeave }: { onPick(kind: Kind): void; onLeave(): void }) {
  const { why, isChecking } = usePasskeyPlace();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">{m.factor_pick()}</p>
      <Option
        label={m.factor_pick_passkey()}
        hint={why ?? m.factor_pick_passkey_hint()}
        disabled={isChecking || why !== null}
        onPick={() => onPick('passkey')}
      />
      <Option label={m.factor_app()} hint={m.factor_pick_app_hint()} onPick={() => onPick('app')} />
      <LaterButton onLeave={onLeave} />
    </div>
  );
}
