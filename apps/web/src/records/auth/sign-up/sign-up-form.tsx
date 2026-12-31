import { type AuthSignUpData, authSignUp } from '@kronaut/sdk';
import { Button, Input, Label } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode, errorDetails } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { m as shared } from '../../../base/locale/i18n.ts';
import { m } from '../../../i18n/account.ts';
import { passwordHint, passwordProblem, policyMessage } from '../password-policy.ts';
import { rememberSignUp, signUpOffer } from './sign-up-offer.ts';
import { cleanName, isName, NAME_MAX_LENGTH } from './workspace-name.ts';

interface Outcomes {
  onSignedUp?(): void;
  onNameRefused?(): void;
  // Null when the form is sent again.
  onAddressRefused(email: string | null): void;
}

function refusal(error: unknown): string {
  const code = errorCode(error);
  const detail = errorDetails(error)[0]?.code ?? '';
  return (code === 'unprocessable' ? policyMessage(detail) : null) ?? apiErrorMessage(code);
}

function refusesName(error: unknown): boolean {
  return errorDetails(error).some(({ path }) => path === 'workspace');
}

function refusesAddress(error: unknown): boolean {
  return errorDetails(error).some(({ code }) => code === 'address_changed');
}

function useSignUp({ onSignedUp, onNameRefused, onAddressRefused }: Outcomes) {
  const client = useApiClient();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async (typed: Pick<AuthSignUpData['body'], 'email' | 'password' | 'workspace'>) => {
      const { timeZone: timezone } = Intl.DateTimeFormat().resolvedOptions();
      await authSignUp({ client, body: { ...typed, timezone, locale } });
    },
    meta: { authAttempt: true },
    // The answer changed since the page asked: the page then says so instead of this form.
    onMutate: () => onAddressRefused(null),
    onError: async (error, { email }) => {
      if (refusesName(error)) return onNameRefused?.();
      if (refusesAddress(error)) onAddressRefused(email);
      if (!['conflict', 'forbidden'].includes(errorCode(error))) return;
      await queryClient.invalidateQueries({ queryKey: signUpOffer(client).queryKey });
    },
    onSuccess: async () => {
      queryClient.clear();
      rememberSignUp(queryClient);
      onSignedUp?.();
      await navigate({ to: '/second-factor', replace: true, state: { hasSignedUp: true } });
    },
  });
}

interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly input: ReactNode;
}

function Field({ id, label, hint, input }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}

interface WorkspaceStepProps {
  readonly name: string;
  readonly isRefused: boolean;
  onNamed(name: string): void;
}

export function WorkspaceStep({ name, isRefused, onNamed }: WorkspaceStepProps) {
  const [isBad, setIsBad] = useState(isRefused);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = cleanName(String(new FormData(event.currentTarget).get('workspace') ?? ''));
    setIsBad(!isName(typed));
    if (isName(typed)) onNamed(typed);
  };
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {isBad ? (
        <p role="alert" className="text-destructive text-sm">
          {m.sign_up_workspace_refused({ max: NAME_MAX_LENGTH })}
        </p>
      ) : null}
      <Field
        id="sign-up-workspace"
        label={m.sign_up_workspace()}
        hint={m.sign_up_workspace_hint()}
        input={
          <Input
            id="sign-up-workspace"
            name="workspace"
            defaultValue={name}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="organization"
            aria-describedby="sign-up-workspace-hint"
            required
          />
        }
      />
      <Button type="submit">{m.sign_up_continue()}</Button>
    </form>
  );
}

interface PasswordStepProps extends Outcomes {
  readonly email: string;
  // Null when the account is there already and only needs its password.
  readonly workspace: string | null;
  onBack?(): void;
}

export function PasswordStep({ email, workspace, onBack, ...outcomes }: PasswordStepProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const signUp = useSignUp(outcomes);
  const label = workspace === null ? m.sign_up_set_password() : m.sign_up_submit();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (signUp.isPending) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const same = password === String(form.get('confirm') ?? '');
    const found = passwordProblem(password) ?? (same ? null : shared.reset_mismatch());
    setProblem(found);
    if (found === null)
      signUp.mutate({ email, password, ...(workspace === null ? {} : { workspace }) });
  };
  // The page itself says that the address changed, also when another form comes with the new one.
  const isTold = refusesAddress(signUp.error) && signUp.variables?.email !== email;
  const message = problem ?? (signUp.error === null || isTold ? null : refusal(signUp.error));
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {message === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      )}
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <Field
        id="sign-up-password"
        label={m.sign_up_password()}
        hint={passwordHint()}
        input={
          <Input
            id="sign-up-password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="sign-up-password-hint"
            required
          />
        }
      />
      <Field
        id="sign-up-confirm"
        label={m.sign_up_confirm()}
        input={
          <Input
            id="sign-up-confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
          />
        }
      />
      <Button type="submit" disabled={signUp.isPending}>
        {signUp.isPending && workspace !== null ? m.sign_up_submitting() : label}
      </Button>
      {onBack === undefined ? null : (
        <Button type="button" variant="ghost" onClick={onBack} disabled={signUp.isPending}>
          {m.sign_up_back()}
        </Button>
      )}
    </form>
  );
}
