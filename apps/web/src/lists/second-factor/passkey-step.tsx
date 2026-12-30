import { Button, Input, Label } from '@kronaut/ui';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { m } from '../../i18n/account.ts';
import {
  makeProblem,
  type NewPasskeyOptions,
  type Passkey,
  restartReason,
  useMakePasskey,
  usePasskeys,
} from './passkey-requests.ts';
import type { Codes } from './requests.ts';

export const PASSKEY_NAME_MAX = 60;

// Signed publishing will need a host below the company's domain, and that move ends every passkey made before it.
export function hostWarning(host: string | null): string | null {
  if (host === null) return null;
  const labels = host.split('.').length;
  if (labels === 2) return m.passkey_host_bare({ host });
  return labels === 3 ? m.passkey_host_maybe({ host }) : null;
}

// A removed passkey leaves a gap in the numbers, so the count alone could give a name twice.
export function nextName(items: readonly Pick<Passkey, 'name'>[]): string {
  const taken = new Set(items.map(({ name }) => name));
  let number = items.length + 1;
  while (taken.has(m.passkey_default_name({ number }))) number += 1;
  return m.passkey_default_name({ number });
}

interface PasskeyStepProps {
  readonly options: NewPasskeyOptions | null;
  onMade(codes: Codes): void;
  onRestart(reason: string): void;
  onLeave(): void;
}

export function PasskeyStep({ options, onMade, onRestart, onLeave }: PasskeyStepProps) {
  const passkeys = usePasskeys().data;
  const [typed, setTyped] = useState<string | null>(null);
  const make = useMakePasskey(onMade);
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  const name = typed ?? nextName(passkeys?.items ?? []);
  const isFirst = passkeys?.items.every(({ state }) => state !== 'counts') === true;
  const warning = isFirst ? hostWarning(passkeys.host) : null;
  const problem = makeProblem(make.error);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (make.isPending || name.trim() === '') return;
    const wanted = { name, options };
    make.mutate(wanted, {
      onError: (error) => {
        const reason = restartReason(error, wanted);
        if (reason !== null) onRestart(reason);
      },
    });
  };
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      <p className="text-sm">{m.passkey_intro()}</p>
      {warning === null ? null : (
        <p role="note" className="rounded-md border bg-secondary px-3 py-2 text-sm">
          {warning}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{m.passkey_name()}</Label>
        <Input
          ref={field}
          id={id}
          required
          maxLength={PASSKEY_NAME_MAX}
          value={name}
          onChange={(event) => setTyped(event.currentTarget.value)}
        />
      </div>
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <Button type="submit" aria-disabled={make.isPending} disabled={name.trim() === ''}>
        {m.passkey_make()}
      </Button>
      <Button type="button" variant="ghost" disabled={make.isPending} onClick={onLeave}>
        {m.factor_later()}
      </Button>
    </form>
  );
}
