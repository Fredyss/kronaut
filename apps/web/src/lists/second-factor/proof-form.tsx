import { Button, type ButtonProps, Input, Label } from '@kronaut/ui';
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { useIsBusy, useIsChanging } from '../../base/ui/use-stay.ts';
import { CodeField } from '../../records/auth/code-field.tsx';
import { promptProblem, usePasskeyPrompt } from '../../records/auth/passkey-prompt.ts';
import {
  type Proof,
  type ProofWays,
  useProofWays,
  type Way,
  wayOf,
} from '../../records/auth/second-factor.ts';
import { SetUpLink, stalePasskeysText } from '../../records/auth/stale-passkeys.tsx';

interface ProofFormProps {
  readonly submitLabel: string;
  readonly tone?: ButtonProps['variant'];
  readonly pending: boolean;
  readonly problem: string | null;
  readonly blocked?: boolean;
  readonly children?: ReactNode;
  onSubmit(proof: Proof): void;
  onCancel(): void;
}

interface PartProps extends Omit<ProofFormProps, 'onCancel' | 'children'> {
  readonly typed: ProofWays['typed'];
  readonly actions: ReactNode;
}

function Problem({ text }: { readonly text: string | null }) {
  if (text === null) return null;
  return (
    <p role="alert" className="text-destructive text-sm">
      {text}
    </p>
  );
}

function PasskeyPart(props: PartProps) {
  const { submitLabel, tone, pending, problem, blocked = false, onSubmit, actions } = props;
  const prompt = usePasskeyPrompt();
  const busy = pending || prompt.isPending;
  const failed = prompt.error === null ? problem : promptProblem(prompt.error);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && !blocked) prompt.mutate(undefined, { onSuccess: onSubmit });
      }}
    >
      <p className="text-muted-foreground text-sm">{m.reauth_passkey_body()}</p>
      <Problem text={busy ? null : failed} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant={tone} disabled={blocked} aria-disabled={busy}>
          {submitLabel}
        </Button>
        {actions}
      </div>
    </form>
  );
}

function TypedPart(props: PartProps) {
  const { submitLabel, tone, pending, problem, blocked, typed, onSubmit, actions } = props;
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const id = useId();
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pending) onSubmit({ password, code });
  };
  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{m.login_password()}</Label>
        <Input
          ref={first}
          id={id}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </div>
      <CodeField value={code} onChange={setCode} />
      {typed === 'app_off' ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
      <Problem text={problem} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="sm"
          variant={tone}
          disabled={pending || blocked === true || password === '' || code.trim() === ''}
        >
          {submitLabel}
        </Button>
        {actions}
      </div>
    </form>
  );
}

export function ProofForm({ children, onCancel, pending, ...rest }: ProofFormProps) {
  const ways = useProofWays();
  const [picked, setPicked] = useState<Way | null>(null);
  const way = wayOf(ways, picked);
  const isBusy = useIsBusy();
  const isChanging = useIsChanging();
  const cancel = (
    <Button type="button" size="sm" variant="ghost" disabled={isChanging} onClick={onCancel}>
      {m.inbox_cancel()}
    </Button>
  );
  if (way === 'typed' && ways.typed === 'none') {
    return (
      <div className="flex max-w-sm flex-col gap-4">
        <p className="text-sm">{stalePasskeysText(ways)}</p>
        <div className="flex flex-wrap gap-2">
          <SetUpLink setUp={ways.setUp} />
          {cancel}
        </div>
      </div>
    );
  }
  const actions = (
    <>
      {ways.passkey && ways.typed !== 'none' ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setPicked(way === 'passkey' ? 'typed' : 'passkey')}
        >
          {way === 'passkey' ? m.reauth_use_password() : m.reauth_use_passkey()}
        </Button>
      ) : null}
      {cancel}
    </>
  );
  const Part = way === 'passkey' ? PasskeyPart : TypedPart;
  return (
    <div className="flex max-w-sm flex-col gap-4">
      {children}
      <Part
        key={ways.userId}
        {...rest}
        pending={pending || isBusy}
        typed={ways.typed}
        actions={actions}
      />
    </div>
  );
}
