import { Button } from '@kronaut/ui';
import { m } from '../../i18n/settings.ts';
import { browserHasPasskeys } from '../../records/auth/passkey-support.ts';
import { usePasskeys } from './passkey-requests.ts';

export type Kind = 'passkey' | 'app';

// Null when a passkey can be made here.
export function useWhyNoPasskey(): string | null {
  const passkeys = usePasskeys().data;
  if (passkeys?.host === null) return m.factor_no_host();
  return browserHasPasskeys() ? null : m.factor_no_browser();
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

export function ChooseStep({ onPick, onLeave }: { onPick(kind: Kind): void; onLeave(): void }) {
  const why = useWhyNoPasskey();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">{m.factor_pick()}</p>
      <Option
        label={m.factor_pick_passkey()}
        hint={why ?? m.factor_pick_passkey_hint()}
        disabled={why !== null}
        onPick={() => onPick('passkey')}
      />
      <Option label={m.factor_app()} hint={m.factor_pick_app_hint()} onPick={() => onPick('app')} />
      <Button type="button" variant="ghost" onClick={onLeave}>
        {m.factor_later()}
      </Button>
    </div>
  );
}
