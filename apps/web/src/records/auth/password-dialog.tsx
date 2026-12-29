import { Button, Input, Label, trapTab } from '@kronaut/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { errorCode } from '../../base/api/errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { CodeField } from './code-field.tsx';
import { type Proof, useTotpState } from './second-factor.ts';

interface PasswordDialogProps {
  readonly body?: string;
  readonly pending: boolean;
  readonly error: Error | null;
  onConfirm(proof: Proof): void;
  onClose(): void;
}

function failureText(error: Error, coded: boolean): string {
  if (errorCode(error) === 'rate_limited') return m.error_rate_limited();
  return coded ? m.approval_reauth_failed_code() : m.approval_reauth_failed();
}

export function PasswordDialog({ body, pending, error, onConfirm, onClose }: PasswordDialogProps) {
  const totp = useTotpState();
  const coded = totp !== 'none';
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const filled = password !== '' && (!coded || code.trim() !== '');
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const inputId = useId();
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    input.current?.focus();
    return () => opener?.focus();
  }, []);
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
          {m.approval_reauth_title()}
        </h2>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {coded ? m.approval_reauth_body_code() : (body ?? m.approval_reauth_body())}
        </p>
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
              aria-invalid={error !== null && errorCode(error) !== 'rate_limited'}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
          </div>
          {coded ? <CodeField value={code} onChange={setCode} /> : null}
          {totp === 'off' ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
          {error === null ? null : (
            <p role="alert" className="text-destructive text-sm">
              {failureText(error, coded)}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {m.inbox_confirm_back()}
            </Button>
            <Button type="submit" disabled={pending || !filled}>
              {m.approval_reauth_confirm()}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
