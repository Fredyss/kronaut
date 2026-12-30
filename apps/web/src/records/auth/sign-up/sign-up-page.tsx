import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { m as shared } from '../../../base/locale/i18n.ts';
import { m } from '../../../i18n/account.ts';
import { AuthLayout } from '../auth-layout.tsx';
import { rememberAccountHere } from './has-account.ts';
import { PasswordStep, WorkspaceStep } from './sign-up-form.tsx';
import { signUpOffer } from './sign-up-offer.ts';

const route = getRouteApi('/sign-up');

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
        {step === undefined ? null : <p className="text-muted-foreground text-xs">{step}</p>}
        <CardTitle>
          <h1>{title}</h1>
        </CardTitle>
        {text === undefined ? null : (
          <CardDescription className="break-words">{text}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  );
}

function ToSignIn() {
  const { next } = route.useSearch();
  return (
    <p className="text-center text-muted-foreground text-sm">
      <Link
        to="/login"
        search={{ reason: 'has_account', ...(next === undefined ? {} : { next }) }}
        onClick={rememberAccountHere}
        className="text-foreground underline underline-offset-4"
      >
        {m.sign_up_have_account()}
      </Link>
    </p>
  );
}

function NewPerson({ email }: { readonly email: string }) {
  const [workspace, setWorkspace] = useState('');
  const [isNamed, setIsNamed] = useState(false);
  const step = m.sign_up_step({ step: isNamed ? 2 : 1, of: 2 });
  if (!isNamed) {
    const name = (typed: string) => {
      setWorkspace(typed);
      setIsNamed(true);
    };
    return (
      <Screen title={m.sign_up_title()} step={step} text={m.sign_up_subtitle({ email })}>
        <WorkspaceStep name={workspace} onNamed={name} />
        <ToSignIn />
      </Screen>
    );
  }
  return (
    <Screen
      title={m.sign_up_password_title()}
      step={step}
      text={m.sign_up_password_subtitle({ email })}
    >
      <PasswordStep email={email} workspace={workspace} />
      <Button type="button" variant="ghost" onClick={() => setIsNamed(false)}>
        {m.sign_up_back()}
      </Button>
    </Screen>
  );
}

function Offer() {
  const offer = useQuery(signUpOffer(useApiClient()));
  if (offer.isPending) return <p className="text-muted-foreground text-sm">{shared.loading()}</p>;
  if (offer.data?.state === 'new') return <NewPerson email={offer.data.email} />;
  if (offer.data?.state === 'no_password') {
    const { email } = offer.data;
    return (
      <Screen title={m.sign_up_title()} text={m.sign_up_password_subtitle({ email })}>
        <PasswordStep email={email} workspace={null} />
        <ToSignIn />
      </Screen>
    );
  }
  const isReady = offer.data?.state === 'ready';
  const problem = offer.isError ? apiErrorMessage(errorCode(offer.error)) : m.sign_up_closed();
  return (
    <Screen title={m.sign_up_title()}>
      <p role="alert" className="text-sm">
        {isReady ? m.sign_up_taken() : problem}
      </p>
      <ToSignIn />
    </Screen>
  );
}

export function SignUpPage() {
  return (
    <AuthLayout>
      <Offer />
    </AuthLayout>
  );
}
