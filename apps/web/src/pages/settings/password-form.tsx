import { type AuthPasswordChangeData, authPasswordChange } from '@kronaut/sdk';
import { Button, Input, Label, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, type RefObject, useEffect, useId, useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorDetails, errorStatus, isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { LostAnswer, useInterrupted } from '../../base/api/session-change.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { useSignInChange } from '../../base/ui/sign-in-change.ts';
import { useHold, useIsBusy, useIsChanging } from '../../base/ui/use-stay.ts';
import { m as accountText } from '../../i18n/account.ts';
import { CodeField } from '../../records/auth/code-field.tsx';
import { promptProblem, usePasskeyPrompt } from '../../records/auth/passkey-prompt.ts';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  passwordHint,
  passwordProblem,
  policyMessage,
} from '../../records/auth/password-policy.ts';
import { type ProofWays, useProofWays, type Way, wayOf } from '../../records/auth/second-factor.ts';
import { SetUpLink, stalePasskeysText } from '../../records/auth/stale-passkeys.tsx';

interface Problems {
  readonly current?: string;
  readonly next?: string;
  readonly repeat?: string;
  readonly form?: string;
}

function serverProblems(error: unknown, coded: boolean): Problems | null {
  if (error instanceof LostAnswer) return { form: accountText.account_password_unsure() };
  if (errorStatus(error) !== 422) return null;
  for (const { path, code } of errorDetails(error)) {
    if (path === 'body.currentPassword' && code === 'incorrect') {
      return {
        current: coded
          ? accountText.account_password_or_code_incorrect()
          : accountText.account_password_incorrect(),
      };
    }
    if (path === 'body.passkey') return { form: m.reauth_passkey_failed() };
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

interface Asked {
  readonly passkey: boolean;
  readonly coded: boolean;
}

function useChangePassword(
  { passkey, coded }: Asked,
  onProblems: (problems: Problems) => void,
  onDone: () => void,
) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const prompt = usePasskeyPrompt();
  const change = useSignInChange({
    change: 'password',
    send: (body: AuthPasswordChangeData['body']) => authPasswordChange({ client, body }),
    onDone: () => {
      toast(accountText.account_password_changed());
      onDone();
    },
    onFailed: (error) => {
      // Seen only when the session works after all: otherwise the sign-in page follows.
      if (isUnauthenticated(error)) return onProblems({ form: m.error_try_again() });
      const found = serverProblems(error, coded);
      if (errorStatus(error) === 0) onProblems({ form: apiErrorMessage(errorCode(error)) });
      else if (found === null) toast(accountText.account_password_failed(), 'destructive');
      else onProblems(found);
    },
    refresh: () => void queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
  const send = ({ current, code, next: newPassword }: Typed) => {
    if (!passkey) {
      change.mutate({ currentPassword: current, newPassword, ...(coded ? { code } : {}) });
      return;
    }
    prompt.mutate(undefined, {
      onSuccess: (proof) => change.mutate({ newPassword, ...proof }),
      onError: (error) => onProblems({ form: promptProblem(error) }),
    });
  };
  return { isPending: change.isPending || prompt.isPending, send };
}

function submitLabel(passkey: boolean, pending: boolean): string {
  if (pending) return accountText.account_saving();
  return passkey ? accountText.account_password_save_passkey() : m.settings_save();
}

interface ProofFieldsProps {
  readonly typed: Typed;
  readonly way: Asked;
  readonly appOff: boolean;
  readonly error: string | undefined;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  onType(part: Partial<Typed>): void;
}

function ProofFields({ typed, way, appOff, error, inputRef, onType }: ProofFieldsProps) {
  if (way.passkey) return null;
  return (
    <>
      <PasswordField
        label={accountText.account_password_current()}
        value={typed.current}
        current
        error={error}
        inputRef={inputRef}
        onChange={(current) => onType({ current })}
      />
      {way.coded ? <CodeField value={typed.code} onChange={(code) => onType({ code })} /> : null}
      {appOff ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
    </>
  );
}

function useTypedPassword(way: Asked, onDone: () => void) {
  const [typed, setTyped] = useState<Typed>({ current: '', code: '', next: '' });
  const [repeat, setRepeat] = useState('');
  const [problems, setProblems] = useState<Problems>({});
  const change = useChangePassword(way, setProblems, onDone);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (change.isPending) return;
    const policy = passwordProblem(typed.next);
    const found: Problems = {
      ...(policy === null ? {} : { next: policy }),
      ...(typed.next === repeat ? {} : { repeat: m.reset_mismatch() }),
    };
    setProblems(found);
    if (Object.keys(found).length === 0) change.send(typed);
  };
  const proof = way.passkey ? [] : [typed.current, ...(way.coded ? [typed.code.trim()] : [])];
  return {
    ...{ typed, repeat, problems, submit, setRepeat, setProblems },
    type: (part: Partial<Typed>) => setTyped((now) => ({ ...now, ...part })),
    isPending: change.isPending,
    filled: ![typed.next, repeat, ...proof].includes(''),
  };
}

function PasswordForm({ ways, onDone }: { readonly ways: ProofWays; onDone(): void }) {
  const [picked, setPicked] = useState<Way | null>(null);
  const way = { passkey: wayOf(ways, picked) === 'passkey', coded: ways.typed !== 'password' };
  const form = useTypedPassword(way, onDone);
  const { typed, problems, isPending } = form;
  const isBusy = useIsBusy();
  const isChanging = useIsChanging();
  useHold(problems.form === undefined ? null : 'notice');
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <form noValidate className="flex max-w-sm flex-col gap-4 px-6 py-4" onSubmit={form.submit}>
      <ProofFields
        {...{ typed, way }}
        appOff={ways.typed === 'app_off'}
        error={problems.current}
        inputRef={first}
        onType={form.type}
      />
      <PasswordField
        label={m.reset_password()}
        value={typed.next}
        error={problems.next}
        hint={passwordHint()}
        {...(way.passkey ? { inputRef: first } : {})}
        onChange={(next) => form.type({ next })}
      />
      <PasswordField
        label={accountText.account_password_repeat()}
        value={form.repeat}
        error={problems.repeat}
        onChange={form.setRepeat}
      />
      {problems.form === undefined ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problems.form}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!form.filled || isPending || isBusy}>
          {submitLabel(way.passkey, isPending)}
        </Button>
        {ways.passkey && ways.typed !== 'none' ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setPicked(way.passkey ? 'typed' : 'passkey');
              form.setProblems({});
            }}
          >
            {way.passkey ? m.reauth_use_password() : m.reauth_use_passkey()}
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="ghost" disabled={isChanging} onClick={onDone}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </form>
  );
}

function StaleNote({ ways, onDone }: { readonly ways: ProofWays; onDone(): void }) {
  return (
    <div className="flex max-w-sm flex-col items-start gap-4 px-6 py-4">
      <p className="text-sm">{stalePasskeysText(ways)}</p>
      <div className="flex flex-wrap gap-2">
        <SetUpLink setUp={ways.setUp} />
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </div>
  );
}

export function PasswordCard() {
  const [open, setOpen] = useState(false);
  const ways = useProofWays();
  const close = () => setOpen(false);
  const show = () => {
    setIsUnsure(false);
    setOpen(true);
  };
  const [isUnsure, setIsUnsure] = useState(useInterrupted('password'));
  useHold(isUnsure ? 'notice' : null);
  const Form = ways.passkey || ways.typed !== 'none' ? PasswordForm : StaleNote;
  return (
    <SettingsCard title={m.login_password()}>
      {isUnsure ? (
        <p role="alert" className="px-6 py-4 text-destructive text-sm">
          {accountText.account_password_unsure()}
        </p>
      ) : null}
      {open ? (
        <Form ways={ways} onDone={close} />
      ) : (
        <SettingsRow label={m.login_password()}>
          <Button type="button" size="sm" variant="outline" onClick={show}>
            {accountText.account_password_change()}
          </Button>
        </SettingsRow>
      )}
    </SettingsCard>
  );
}
