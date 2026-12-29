import { authPasswordChange } from '@kronaut/sdk';
import { Button, Input, Label, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, type RefObject, useEffect, useId, useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorDetails, errorStatus, isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { CodeField } from '../../records/auth/code-field.tsx';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  passwordHint,
  passwordProblem,
  policyMessage,
} from '../../records/auth/password-policy.ts';
import { useTotpState } from '../../records/auth/second-factor.ts';

interface Problems {
  readonly current?: string;
  readonly next?: string;
  readonly repeat?: string;
}

function serverProblems(error: unknown, coded: boolean): Problems | null {
  if (errorStatus(error) !== 422) return null;
  for (const { path, code } of errorDetails(error)) {
    if (path === 'body.currentPassword' && code === 'incorrect') {
      return {
        current: coded
          ? settingsText.settings_password_or_code_incorrect()
          : settingsText.settings_password_incorrect(),
      };
    }
    const policy = path === 'body.newPassword' ? policyMessage(code) : null;
    if (policy !== null) return { next: policy };
  }
  return null;
}

interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly current?: boolean;
  readonly error: string | undefined;
  readonly hint?: string;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
  onChange(value: string): void;
}

function PasswordField({ label, value, current, error, hint, inputRef, onChange }: FieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        ref={inputRef}
        id={id}
        type="password"
        value={value}
        {...(current === true
          ? { autoComplete: 'current-password' }
          : {
              autoComplete: 'new-password',
              minLength: PASSWORD_MIN_LENGTH,
              maxLength: PASSWORD_MAX_LENGTH,
            })}
        aria-invalid={error !== undefined}
        aria-describedby={note === undefined ? undefined : `${id}-note`}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {note === undefined ? null : (
        <p
          id={`${id}-note`}
          className={
            error === undefined ? 'text-muted-foreground text-xs' : 'text-destructive text-sm'
          }
        >
          {note}
        </p>
      )}
    </div>
  );
}

interface Typed {
  readonly current: string;
  readonly code: string;
  readonly next: string;
}

function useChangePassword(
  coded: boolean,
  onProblems: (problems: Problems) => void,
  onDone: () => void,
) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: ({ current, code, next }: Typed) =>
      authPasswordChange({
        client,
        body: { currentPassword: current, newPassword: next, ...(coded ? { code } : {}) },
      }),
    onSuccess: () => {
      toast(settingsText.settings_password_changed());
      onDone();
      return queryClient.invalidateQueries({ queryKey: ME_KEY });
    },
    onError: async (error) => {
      if (isUnauthenticated(error)) return;
      const found = serverProblems(error, coded);
      if (found === null) toast(settingsText.settings_password_failed(), 'destructive');
      else onProblems(found);
      await queryClient.invalidateQueries({ queryKey: ME_KEY });
    },
  });
}

function PasswordForm({ onDone }: { onDone(): void }) {
  const totp = useTotpState();
  const coded = totp !== 'none';
  const [typed, setTyped] = useState<Typed>({ current: '', code: '', next: '' });
  const [repeat, setRepeat] = useState('');
  const [problems, setProblems] = useState<Problems>({});
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const change = useChangePassword(coded, setProblems, onDone);
  const type = (part: Partial<Typed>) => setTyped((now) => ({ ...now, ...part }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (change.isPending) return;
    const policy = passwordProblem(typed.next);
    const found: Problems = {
      ...(policy === null ? {} : { next: policy }),
      ...(typed.next === repeat ? {} : { repeat: m.reset_mismatch() }),
    };
    setProblems(found);
    if (Object.keys(found).length === 0) change.mutate(typed);
  };
  const needed = [typed.current, typed.next, repeat, ...(coded ? [typed.code.trim()] : [])];
  return (
    <form noValidate className="flex max-w-sm flex-col gap-4 px-6 py-4" onSubmit={submit}>
      <PasswordField
        label={settingsText.settings_password_current()}
        value={typed.current}
        current
        error={problems.current}
        inputRef={first}
        onChange={(current) => type({ current })}
      />
      {coded ? <CodeField value={typed.code} onChange={(code) => type({ code })} /> : null}
      {totp === 'off' ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
      <PasswordField
        label={m.reset_password()}
        value={typed.next}
        error={problems.next}
        hint={passwordHint()}
        onChange={(next) => type({ next })}
      />
      <PasswordField
        label={settingsText.settings_password_repeat()}
        value={repeat}
        error={problems.repeat}
        onChange={setRepeat}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={needed.includes('') || change.isPending}>
          {change.isPending ? settingsText.settings_saving() : m.settings_save()}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </form>
  );
}

export function PasswordCard() {
  const [open, setOpen] = useState(false);
  return (
    <SettingsCard title={m.login_password()}>
      {open ? (
        <PasswordForm onDone={() => setOpen(false)} />
      ) : (
        <SettingsRow label={m.login_password()}>
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
            {settingsText.settings_password_change()}
          </Button>
        </SettingsRow>
      )}
    </SettingsCard>
  );
}
