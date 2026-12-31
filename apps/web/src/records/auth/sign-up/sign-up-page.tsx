import type { AuthSignUpOfferResponse } from '@kronaut/sdk';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate, useRouter } from '@tanstack/react-router';
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { m as shared } from '../../../base/locale/i18n.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { usePageState } from '../../../base/ui/use-page-state.ts';
import { m } from '../../../i18n/account.ts';
import { AuthLayout } from '../auth-layout.tsx';
import { rememberAccountHere } from './has-account.ts';
import {
  isSigningUp,
  PasswordStep,
  refusesName,
  type SignUp,
  useEarlier,
  useSignUp,
  WorkspaceStep,
} from './sign-up-form.tsx';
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

function Notice({ text }: { readonly text: string }) {
  return (
    <p role="alert" className="wrap-anywhere mb-4 rounded-md border bg-card p-3 text-sm">
      {text}
    </p>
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

function focusFirst({ current }: RefObject<HTMLDivElement | null>): void {
  current?.querySelector<HTMLInputElement>('input:not([hidden])')?.focus();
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
  // The answer to an attempt can come after the person left.
  const isHere = useRef(false);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);
  const back = () => {
    if (isHere.current) router.history.back();
  };
  return { named, typed, name, back };
}

interface NewPersonProps {
  readonly email: string;
  readonly steps: ReturnType<typeof useSteps>;
  readonly signUp: SignUp;
}

function NewPerson({ email, steps, signUp }: NewPersonProps) {
  const { named, typed, name, back } = steps;
  const isNamed = named !== undefined;
  // Someone can go back while the account is being made or the next page loads.
  const isWaiting = !isNamed && (signUp.isPending || signUp.isSuccess);
  const shows = isWaiting ? 'wait' : isNamed ? 'password' : 'name';
  const page = useRef<HTMLDivElement>(null);
  const shown = useRef(signUp.isIdle ? shows : 'wait');
  useLayoutEffect(() => {
    const before = shown.current;
    if (before === shows) return;
    shown.current = shows;
    // Whoever goes on to the other step has read the problem. Only a refused name leads there itself.
    const isRead = shows === 'name' ? !refusesName(signUp.error) : shows === 'password';
    if (before !== 'wait' && isRead) signUp.reset();
    focusFirst(page);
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
          <WorkspaceStep name={typed} email={email} signUp={signUp} onNamed={name} />
          <ToSignIn label={m.sign_up_have_account()} />
        </Screen>
      )}
    </div>
  );
}

interface OfferedProps {
  onSubmitted(): void;
  readonly wasUnderWay: boolean;
  readonly offer: AuthSignUpOfferResponse | undefined;
  readonly error: unknown;
  onAddressRefused(email: string | null): void;
}

// Another form came after an attempt.
function useFocusOnChange(state: string | undefined, hasFailed: boolean) {
  const page = useRef<HTMLDivElement>(null);
  const before = useRef(state);
  useLayoutEffect(() => {
    if (before.current !== state || hasFailed) focusFirst(page);
    before.current = state;
  }, [state, hasFailed]);
  return page;
}

// Holds the attempt, which outlives its form. Offer would ask the server again once the cache is cleared.
function Offered(props: OfferedProps) {
  const { wasUnderWay, offer, error, onAddressRefused, onSubmitted } = props;
  const steps = useSteps();
  const signUp = useSignUp({
    onNameRefused: steps.named === undefined ? undefined : steps.back,
    onAddressRefused,
  });
  const earlier = useEarlier(wasUnderWay, signUp);
  const page = useFocusOnChange(offer?.state, earlier === 'failed');
  if (earlier === 'running') return <LoadState failed={false} />;
  if (offer?.state === 'new' || offer?.state === 'no_password') {
    const { state, email } = offer;
    return (
      <div ref={page} onSubmit={onSubmitted}>
        {earlier === 'failed' ? <Notice text={apiErrorMessage('internal')} /> : null}
        {state === 'new' ? (
          <NewPerson email={email} steps={steps} signUp={signUp} />
        ) : (
          <Screen title={m.sign_up_title()} text={m.sign_up_ready_for({ email })}>
            <PasswordStep email={email} workspace={null} signUp={signUp} />
            <ToSignIn label={m.sign_up_other_account()} />
          </Screen>
        )}
      </div>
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
  const queryClient = useQueryClient();
  const [wasUnderWay, setWasUnderWay] = useState(() => isSigningUp(queryClient));
  const [refused, setRefused] = useState<string | null>(null);
  if (offer.isPending) return <p className="text-muted-foreground text-sm">{shared.loading()}</p>;
  const email = offer.data?.state === 'closed' ? undefined : offer.data?.email;
  const hasChanged = refused !== null && email !== undefined && email !== refused;
  return (
    <>
      {hasChanged ? <Notice text={m.sign_up_address_changed({ email })} /> : null}
      <Offered
        wasUnderWay={wasUnderWay}
        offer={offer.data}
        error={offer.error}
        onAddressRefused={setRefused}
        onSubmitted={() => setWasUnderWay(false)}
      />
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
