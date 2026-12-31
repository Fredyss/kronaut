import { Button, Input, Label, trapTab } from '@kronaut/ui';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { errorCode } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { CodeField } from './code-field.tsx';
import { promptProblem, usePasskeyPrompt } from './passkey-prompt.ts';
import { type Proof, type ProofWays, useProofWays, type Way, wayOf } from './second-factor.ts';
import { SetUpLink, stalePasskeysText } from './stale-passkeys.tsx';

interface PasswordDialogProps {
  readonly body?: string;
  readonly pending: boolean;
  readonly error: Error | null;
  onConfirm(proof: Proof): void;
  onClose(): void;
}

interface PartProps extends Omit<PasswordDialogProps, 'body'> {
  readonly typed: ProofWays['typed'];
  readonly children: ReactNode;
}

// These say nothing about what was typed.
const NOT_A_WRONG_PROOF: ReadonlySet<string> = new Set(['rate_limited', 'unavailable', 'conflict']);

function Failure({ error, text }: { readonly error: Error | null; readonly text: string }) {
  if (error === null) return null;
  const code = errorCode(error);
  return (
    <p role="alert" className="text-destructive text-sm">
      {NOT_A_WRONG_PROOF.has(code) ? apiErrorMessage(code) : text}
    </p>
  );
}

function PasskeyPart({ pending, error, onConfirm, onClose, children }: PartProps) {
  const prompt = usePasskeyPrompt();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  const busy = pending || prompt.isPending;
  return (
    <div className="flex flex-col gap-3">
      {busy ? null : (
        <Failure
          error={prompt.error ?? error}
          text={prompt.error === null ? m.reauth_passkey_failed() : promptProblem(prompt.error)}
        />
      )}
      <Button
        ref={button}
        type="button"
        aria-disabled={busy}
        onClick={() => {
          if (!busy) prompt.mutate(undefined, { onSuccess: onConfirm });
        }}
      >
        {m.reauth_passkey_confirm()}
      </Button>
      <div className="flex flex-wrap justify-end gap-2">
        {children}
        <Button type="button" variant="ghost" onClick={onClose}>
          {m.inbox_confirm_back()}
        </Button>
      </div>
    </div>
  );
}

function TypedPart({ typed, pending, error, onConfirm, onClose, children }: PartProps) {
  const coded = typed !== 'password';
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const filled = password !== '' && (!coded || code.trim() !== '');
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  useEffect(() => input.current?.focus(), []);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (filled && !pending) onConfirm(coded ? { password, code } : { password });
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={inputId}>{m.login_password()}</Label>
        <Input
          ref={input}
          id={inputId}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          aria-invalid={error !== null && !NOT_A_WRONG_PROOF.has(errorCode(error))}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </div>
      {coded ? <CodeField value={code} onChange={setCode} /> : null}
      {typed === 'app_off' ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
      <Failure
        error={error}
        text={coded ? m.approval_reauth_failed_code() : m.approval_reauth_failed()}
      />
      <div className="flex flex-wrap justify-end gap-2">
        {children}
        <Button type="button" variant="ghost" onClick={onClose}>
          {m.inbox_confirm_back()}
        </Button>
        <Button type="submit" disabled={pending || !filled}>
          {m.approval_reauth_confirm()}
        </Button>
      </div>
    </form>
  );
}

function wordsOf(way: Way, { typed, setUp }: ProofWays, body: string | undefined) {
  if (way === 'passkey') return { title: m.reauth_passkey_title(), text: m.reauth_passkey_body() };
  const title = m.approval_reauth_title();
  if (typed === 'password') return { title, text: body ?? m.approval_reauth_body() };
  if (typed !== 'none') return { title, text: m.approval_reauth_body_code() };
  return { title: m.reauth_passkey_title(), text: stalePasskeysText({ setUp }) };
}

export function PasswordDialog({ body, error, onConfirm, onClose, ...rest }: PasswordDialogProps) {
  const ways = useProofWays();
  const { passkey, typed } = ways;
  const [picked, setPicked] = useState<Way | null>(null);
  const [sent, setSent] = useState<Way | null>(null);
  const way = wayOf(ways, picked);
  const titleId = useId();
  const bodyId = useId();
  // Read while rendering: by the time an effect runs here, the part below has taken the focus.
  const [opener] = useState(() => document.activeElement);
  const [around] = useState(() => opener?.closest<HTMLElement>('[tabindex="-1"]'));
  useEffect(() => {
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      else if (document.activeElement === document.body) around?.focus({ preventScroll: true });
    };
  }, [opener, around]);
  const words = wordsOf(way, ways, body);
  const part = {
    ...rest,
    typed,
    error: sent === null || sent === way ? error : null,
    onConfirm: (proof: Proof) => {
      setSent(way);
      onConfirm(proof);
    },
    onClose,
  };
  const other = way === 'passkey' ? 'typed' : 'passkey';
  const Part = way === 'passkey' ? PasskeyPart : TypedPart;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
          trapTab(event);
        }}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-5 shadow-lg"
      >
        <h2 id={titleId} className="font-medium text-lg">
          {words.title}
        </h2>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {words.text}
        </p>
        {way === 'typed' && typed === 'none' ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button autoFocus type="button" variant="ghost" onClick={onClose}>
              {m.inbox_confirm_back()}
            </Button>
            <SetUpLink setUp={ways.setUp} />
          </div>
        ) : (
          <Part {...part}>
            {passkey && typed !== 'none' ? (
              <Button type="button" variant="ghost" onClick={() => setPicked(other)}>
                {way === 'passkey' ? m.reauth_use_password() : m.reauth_use_passkey()}
              </Button>
            ) : null}
          </Part>
        )}
      </div>
    </div>
  );
}
