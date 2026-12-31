import type { AuthSignUpOfferResponse } from '@kronaut/sdk';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate, useRouter } from '@tanstack/react-router';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { m as shared } from '../../../base/locale/i18n.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { usePageState } from '../../../base/ui/use-page-state.ts';
import { m } from '../../../i18n/account.ts';
import { AuthLayout } from '../auth-layout.tsx';
import { rememberAccountHere } from './has-account.ts';
import { PasswordStep, refusesName, useSignUp, WorkspaceStep } from './sign-up-form.tsx';
import { signUpOffer } from './sign-up-offer.ts';

const route = getRouteApi('/sign-up');

declare module '@tanstack/react-router' {
  interface HistoryState {
    workspaceName?: string;
    hasSignedUp?: boolean;
  }
}

interface ScreenProps {
  readonly title: string;
  readonly step?: string;
  readonly text?: string;
  readonly children: ReactNode;
}

function Screen({ title, step, text, children }: ScreenProps) {
  return (
    <Card>
      <CardHeader>
        {step && <p className="text-muted-foreground text-xs">{step}</p>}
        <CardTitle>
          <h1>{title}</h1>
        </CardTitle>
        {text && <CardDescription className="wrap-anywhere">{text}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  );
}

function ToSignIn({ label }: { readonly label: string }) {
  const { next } = route.useSearch();
  return (
    <p className="text-center text-muted-foreground text-sm">
      <Link
        to="/login"
        search={{ reason: 'has_account', ...(next === undefined ? {} : { next }) }}
        onClick={rememberAccountHere}
        className="text-foreground underline underline-offset-4"
      >
        {label}
      </Link>
    </p>
  );
}

function useSteps() {
  const router = useRouter();
  const navigate = useNavigate();
  const named = usePageState('/sign-up').workspaceName;
  const [typed, setTyped] = useState(named);
  const name = (workspace: string) => {
    setTyped(workspace);
    void navigate({ to: '/sign-up', search: true, state: { workspaceName: workspace } });
  };
  const back = () => router.history.back();
  return { named, typed, name, back };
}

interface NewPersonProps {
  readonly email: string;
  onAddressRefused(email: string | null): void;
}

function NewPerson({ email, onAddressRefused }: NewPersonProps) {
  const { named, typed, name, back } = useSteps();
  const isNamed = named !== undefined;
  const signUp = useSignUp({ onNameRefused: () => isNamed && back(), onAddressRefused });
  // Someone can go back while the account is being made or the next page loads.
  const isWaiting = !isNamed && (signUp.isPending || signUp.isSuccess);
  const shows = isWaiting ? 'wait' : isNamed ? 'password' : 'name';
  const page = useRef<HTMLDivElement>(null);
  const shown = useRef(shows);
  useLayoutEffect(() => {
    const before = shown.current;
    if (before === shows) return;
    shown.current = shows;
    // Whoever goes back from a problem has read it.
    if (before === 'password' && shows === 'name' && !refusesName(signUp.error)) signUp.reset();
    page.current?.querySelector<HTMLInputElement>('input:not([hidden])')?.focus();
  }, [shows, signUp]);
  if (isWaiting) return <LoadState failed={false} />;
  const step = m.sign_up_step({ step: isNamed ? 2 : 1, of: 2 });
  return (
    <div ref={page}>
      {isNamed ? (
        <Screen
          title={m.sign_up_password_title()}
          step={step}
          text={m.sign_up_password_subtitle({ email })}
        >
          <PasswordStep email={email} workspace={named} signUp={signUp} onBack={back} />
        </Screen>
      ) : (
        <Screen title={m.sign_up_title()} step={step} text={m.sign_up_subtitle({ email })}>
          <WorkspaceStep
            name={typed}
            email={email}
            signUp={signUp}
            onNamed={(workspace) => {
              signUp.reset();
              name(workspace);
            }}
          />
          <ToSignIn label={m.sign_up_have_account()} />
        </Screen>
      )}
    </div>
  );
}

function NewPassword({ email, onAddressRefused }: NewPersonProps) {
  const signUp = useSignUp({ onAddressRefused });
  return <PasswordStep email={email} workspace={null} signUp={signUp} />;
}

interface OfferedProps {
  readonly offer: AuthSignUpOfferResponse | undefined;
  readonly error: unknown;
  onAddressRefused(email: string | null): void;
}

function Offered({ offer, error, onAddressRefused }: OfferedProps) {
  if (offer?.state === 'new') {
    return <NewPerson email={offer.email} onAddressRefused={onAddressRefused} />;
  }
  if (offer?.state === 'no_password') {
    const { email } = offer;
    return (
      <Screen title={m.sign_up_title()} text={m.sign_up_ready_for({ email })}>
        <NewPassword email={email} onAddressRefused={onAddressRefused} />
        <ToSignIn label={m.sign_up_other_account()} />
      </Screen>
    );
  }
  const problem = error === null ? m.sign_up_closed() : apiErrorMessage(errorCode(error));
  return (
    <Screen title={m.sign_up_title()}>
      <p role="alert" className="wrap-anywhere text-sm">
        {offer?.state === 'ready' ? m.sign_up_taken({ email: offer.email }) : problem}
      </p>
      <ToSignIn label={shared.login_title()} />
    </Screen>
  );
}

function Offer() {
  const offer = useQuery(signUpOffer(useApiClient()));
  const [refused, setRefused] = useState<string | null>(null);
  if (offer.isPending) return <p className="text-muted-foreground text-sm">{shared.loading()}</p>;
  const email = offer.data?.state === 'closed' ? undefined : offer.data?.email;
  const hasChanged = refused !== null && email !== undefined && email !== refused;
  return (
    <>
      {hasChanged ? (
        <p role="alert" className="wrap-anywhere mb-4 rounded-md border bg-card p-3 text-sm">
          {m.sign_up_address_changed({ email })}
        </p>
      ) : null}
      <Offered offer={offer.data} error={offer.error} onAddressRefused={setRefused} />
    </>
  );
}

export function SignUpPage() {
  return (
    <AuthLayout>
      <Offer />
    </AuthLayout>
  );
}
