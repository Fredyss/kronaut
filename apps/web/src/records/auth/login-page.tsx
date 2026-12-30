import { authLogin } from '@kronaut/sdk';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { type FormEvent, lazy, Suspense, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { AuthLayout } from './auth-layout.tsx';
import type { CodeRequest } from './code-step.tsx';
import type { LoginReason } from './login-search.ts';
import { safeNext } from './next.ts';
import { PasskeySignIn } from './passkey-sign-in.tsx';
import { passkeysWorkHere } from './passkey-support.ts';
import { rememberAccountHere } from './sign-up/has-account.ts';
import { signUpOffer } from './sign-up/sign-up-offer.ts';

const route = getRouteApi('/login');
const CodeStep = lazy(() =>
  import('./code-step.tsx').then((module) => ({ default: module.CodeStep })),
);

function notice(reason: LoginReason | undefined): string | null {
  if (reason === 'expired') return m.login_session_expired();
  if (reason === 'factor_unsure') return m.login_factor_unsure();
  if (reason === 'password_unsure') return m.login_password_unsure();
  if (reason === 'changes_unsure') return m.login_changes_unsure();
  if (reason === 'password_set') return m.login_password_set();
  return null;
}

interface PasswordStepProps {
  readonly email: string;
  onSignedIn(): Promise<void>;
  onCodeRequired(request: CodeRequest): void;
}

function PasswordStep({ email, onSignedIn, onCodeRequired }: PasswordStepProps) {
  const client = useApiClient();
  const login = useMutation({
    gcTime: 0,
    mutationFn: async (body: { email: string; password: string }) =>
      (await authLogin({ client, body })).data,
    meta: { authAttempt: true },
    onSuccess: async (answer) => {
      if (answer.status === 'code_required') onCodeRequired(answer);
      else await onSignedIn();
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
    });
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {login.error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {apiErrorMessage(errorCode(login.error))}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">{m.login_email()}</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={email}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password">{m.login_password()}</Label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <Button type="submit" disabled={login.isPending}>
        {login.isPending ? m.login_submitting() : m.login_submit()}
      </Button>
    </form>
  );
}

export function LoginPage() {
  const { next, reason } = route.useSearch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [request, setRequest] = useState<CodeRequest | null>(null);
  const [info, setInfo] = useState(() => notice(reason));
  const { data: offer } = useQuery(signUpOffer(useApiClient()));
  const isKnown = offer?.state === 'ready';
  const maySignUp = offer?.state === 'new' || offer?.state === 'no_password';
  const signedIn = async () => {
    rememberAccountHere();
    await queryClient.invalidateQueries({ queryKey: ME_KEY });
    await navigate({ href: safeNext(next), replace: true });
  };
  const toPassword = (text: string | null) => {
    setInfo(text);
    setRequest(null);
  };
  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{request === null ? m.login_title() : m.login_code_title()}</h1>
          </CardTitle>
          {request === null ? <CardDescription>{m.login_subtitle()}</CardDescription> : null}
        </CardHeader>
        <CardContent>
          {request === null ? (
            <div className="flex flex-col gap-5">
              {info === null ? null : (
                <p role="status" className="rounded-md bg-secondary px-3 py-2 text-sm">
                  {info}
                </p>
              )}
              {passkeysWorkHere() ? (
                <>
                  <PasskeySignIn onSignedIn={signedIn} />
                  <p className="text-center text-muted-foreground text-sm">{m.login_or()}</p>
                </>
              ) : null}
              <PasswordStep
                email={isKnown ? offer.email : ''}
                onSignedIn={signedIn}
                onCodeRequired={setRequest}
              />
              {maySignUp ? (
                <p className="text-center text-sm">
                  <Link
                    to="/sign-up"
                    search={next === undefined ? {} : { next }}
                    className="underline underline-offset-4"
                  >
                    {m.login_new_here()}
                  </Link>
                </p>
              ) : null}
            </div>
          ) : (
            <Suspense fallback={<p className="text-muted-foreground text-sm">{m.loading()}</p>}>
              <CodeStep
                request={request}
                onSignedIn={signedIn}
                onExpired={() => toPassword(m.login_code_expired())}
                onBack={() => toPassword(null)}
              />
            </Suspense>
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
