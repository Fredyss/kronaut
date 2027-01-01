import { type AuthSignUpData, authSignUp } from '@kronaut/sdk';
import { Button, Input, Label } from '@kronaut/ui';
import {
  type QueryClient,
  useIsMutating,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { type ComponentProps, type FormEvent, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode, errorDetails } from '../../../base/api/errors.ts';
import { startSession } from '../../../base/api/session-watch.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { useLocale } from '../../../base/locale/context.ts';
import { m as shared } from '../../../base/locale/i18n.ts';
import { m } from '../../../i18n/account.ts';
import { passwordHint, passwordProblem, policyMessage } from '../password-policy.ts';
import { hasSignedUp, rememberSignUp, signUpOffer } from './sign-up-offer.ts';
import { cleanName, isName, NAME_MAX_LENGTH } from './workspace-name.ts';

const SIGN_UP = ['sign-up'];

export function isSigningUp(queryClient: QueryClient): boolean {
  return queryClient.isMutating({ mutationKey: SIGN_UP }) > 0;
}

interface Outcomes {
  readonly onNameRefused: (() => void) | undefined;
  // Null when the form is sent again.
  onAddressRefused(email: string | null): void;
}

function refusal(error: unknown): string {
  const code = errorCode(error);
  const detail = errorDetails(error)[0]?.code ?? '';
  return (code === 'unprocessable' ? policyMessage(detail) : null) ?? apiErrorMessage(code);
}

export function refusesName(error: unknown): boolean {
  return errorDetails(error).some(({ path }) => path === 'workspace');
}

function refusesAddress(error: unknown): boolean {
  return errorDetails(error).some(({ code }) => code === 'address_changed');
}

export type SignUp = ReturnType<typeof useSignUp>;

// The page itself says that the address changed, also when another form comes with the new one.
function failure({ error, variables }: SignUp, email: string): string | null {
  if (error === null || (refusesAddress(error) && variables?.email !== email)) return null;
  return refusal(error);
}

export function useSignUp({ onNameRefused, onAddressRefused }: Outcomes) {
  const client = useApiClient();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SIGN_UP,
    gcTime: 0,
    mutationFn: async (typed: Pick<AuthSignUpData['body'], 'email' | 'password' | 'workspace'>) => {
      const { timeZone: timezone } = Intl.DateTimeFormat().resolvedOptions();
      await authSignUp({ client, body: { ...typed, timezone, locale } });
    },
    meta: { authAttempt: true },
    // The answer changed since the page asked: the page then says so instead of this form.
    onMutate: () => onAddressRefused(null),
    onError: async (error, { email, workspace }) => {
      const isNameRefused = refusesName(error);
      if (isNameRefused) onNameRefused?.();
      // An attempt without a name: the account that only needed a password is gone.
      if (isNameRefused && workspace !== undefined) return;
      if (refusesAddress(error)) onAddressRefused(email);
      if (!isNameRefused && !['conflict', 'forbidden'].includes(errorCode(error))) return;
      await queryClient.invalidateQueries({ queryKey: signUpOffer(client).queryKey });
    },
    onSuccess: async () => {
      startSession(queryClient);
      rememberSignUp(queryClient);
      await navigate({ to: '/second-factor', replace: true, state: { hasSignedUp: true } });
    },
  });
}

// What became of an attempt that was under way when this page opened. It belongs to an earlier visit, so its answer
// doesn't come here.
export function useEarlier(wasUnderWay: boolean, signUp: SignUp): 'running' | 'failed' | null {
  const queryClient = useQueryClient();
  const isRunning = useIsMutating({ mutationKey: SIGN_UP }) > 0;
  if (!wasUnderWay || !signUp.isIdle) return null;
  return isRunning || hasSignedUp(queryClient) ? 'running' : 'failed';
}

interface FieldProps extends ComponentProps<typeof Input> {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
}

function Field({ id, label, hint, ...input }: FieldProps) {
  const hintId = hint && `${id}-hint`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-describedby={hintId} required {...input} />
      {hint && (
        <p id={hintId} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}

interface WorkspaceStepProps {
  readonly name: string | undefined;
  readonly email: string;
  readonly signUp: SignUp;
  onNamed(name: string): void;
}

export function WorkspaceStep({ name, email, signUp, onNamed }: WorkspaceStepProps) {
  const [isBad, setIsBad] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = cleanName(String(new FormData(event.currentTarget).get('workspace') ?? ''));
    setIsBad(!isName(typed));
    if (isName(typed)) onNamed(typed);
  };
  const problem =
    isBad || refusesName(signUp.error)
      ? m.sign_up_workspace_refused({ max: NAME_MAX_LENGTH })
      : failure(signUp, email);
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <Field
        id="sign-up-workspace"
        label={m.sign_up_workspace()}
        hint={m.sign_up_workspace_hint()}
        name="workspace"
        defaultValue={name}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="organization"
      />
      <Button type="submit">{m.sign_up_continue()}</Button>
    </form>
  );
}

interface PasswordStepProps {
  readonly email: string;
  // Null when the account is there already and only needs its password.
  readonly workspace: string | null;
  readonly signUp: SignUp;
  onBack?(): void;
}

export function PasswordStep({ email, workspace, signUp, onBack }: PasswordStepProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const label = workspace === null ? m.sign_up_set_password() : m.sign_up_submit();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // isPending is only known after the next render, which a second click can be ahead of.
    if (signUp.isPending || isSigningUp(queryClient)) return;
    const page = event.currentTarget;
    const form = new FormData(page);
    const password = String(form.get('password') ?? '');
    const same = password === String(form.get('confirm') ?? '');
    const found = passwordProblem(password) ?? (same ? null : shared.reset_mismatch());
    setProblem(found);
    if (found !== null) return;
    const typed = { email, password, ...(workspace === null ? {} : { workspace }) };
    signUp.mutate(typed, {
      // The browser takes the focus away from the button, which is off meanwhile.
      onError: () => {
        if (document.activeElement !== document.body) return;
        page.querySelector<HTMLInputElement>('input:not([hidden])')?.focus();
      },
    });
  };
  // The first step says that the name was refused. This form can also follow an attempt with a name.
  const isTold =
    workspace === null ? signUp.variables?.workspace !== undefined : refusesName(signUp.error);
  const message = problem ?? (isTold ? null : failure(signUp, email));
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {message && (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      )}
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <Field
        id="sign-up-password"
        label={m.sign_up_password()}
        hint={passwordHint()}
        name="password"
        type="password"
        autoComplete="new-password"
      />
      <Field
        id="sign-up-confirm"
        label={m.sign_up_confirm()}
        name="confirm"
        type="password"
        autoComplete="new-password"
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
