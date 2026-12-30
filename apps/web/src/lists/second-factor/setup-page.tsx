import { Button, Card, CardContent, CardHeader, CardTitle, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Navigate, useLocation, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { useInterrupted } from '../../base/api/session-change.ts';
import { useHold } from '../../base/ui/use-stay.ts';
import { m } from '../../i18n/account.ts';
import { AuthLayout } from '../../records/auth/auth-layout.tsx';
import { AppStart, PasskeyStart } from './add-start.tsx';
import { ChooseStep, type Kind, LaterButton, nextStep, usePasskeyPlace } from './choose-step.tsx';
import type { Codes } from './factor-change.ts';
import { MailLink } from './mail-link.tsx';
import type { NewPasskeyOptions } from './passkey-requests.ts';
import { PasskeyStep } from './passkey-step.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import type { StartedSetup } from './requests.ts';
import { ScanStep } from './scan-step.tsx';

const route = getRouteApi('/signed-in/second-factor');

type Step =
  | { readonly name: 'start'; readonly reason: string | null }
  | { readonly name: 'scan'; readonly started: StartedSetup }
  | { readonly name: 'passkey'; readonly options: NewPasskeyOptions }
  | { readonly name: 'codes'; readonly codes: readonly string[] }
  | { readonly name: 'lost' };

const START: Step = { name: 'start', reason: null };

// Going back in the browser changes the kind in the address, and a step belongs to one kind.
function shownStep(step: Step, add: Kind | undefined): Step {
  if (step.name === 'scan') return add === 'app' ? step : START;
  return step.name === 'passkey' && add !== 'passkey' ? START : step;
}

function titleOf(kind: Kind | undefined, before: Me['secondFactor']): string {
  if (kind === 'passkey') return m.passkey_title();
  if (kind === 'app' && before.totp !== 'none') return m.factor_replace_title();
  return kind === 'app' && before.state !== 'none' ? m.factor_app_title() : m.factor_title();
}

function NeedsLink({ onLeave }: { onLeave(): void }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">{m.factor_link_why()}</p>
      <MailLink />
      <Button type="button" size="sm" variant="ghost" className="self-start" onClick={onLeave}>
        {m.factor_later()}
      </Button>
    </div>
  );
}

function LostDevice({ onDone }: { onDone(): void }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-medium text-lg">{m.factor_lost_title()}</h2>
      <p className="text-sm">{m.factor_lost_body()}</p>
      <Button type="button" className="self-start" onClick={onDone}>
        {m.factor_lost_go()}
      </Button>
    </div>
  );
}

function useSteps(before: Me['secondFactor'], add: Kind | undefined) {
  const navigate = useNavigate();
  const wasInterrupted = useInterrupted('factor');
  const [kept, setStep] = useState<Step>(() =>
    wasInterrupted ? { name: 'start', reason: m.factor_change_unsure() } : START,
  );
  const leave = () => {
    const to = before.state === 'none' ? '/' : '/settings/account';
    void navigate({ to, replace: true, ignoreBlocker: true });
  };
  const restart = (reason: string) => setStep({ name: 'start', reason });
  const finish = (kind: Kind, codes: Codes) => {
    if (codes !== null) return setStep({ name: 'codes', codes });
    if (before.setupUntil !== null) return setStep({ name: 'lost' });
    toast(kind === 'app' ? m.factor_app_added() : m.passkey_added());
    return leave();
  };
  return { step: shownStep(kept, add), setStep, restart, finish, leave };
}

interface StepsProps {
  readonly before: Me['secondFactor'];
  readonly add: Kind | undefined;
}

function Steps({ before, add }: StepsProps) {
  const client = useApiClient();
  const factor = useQuery(meQuery(client)).data?.secondFactor ?? before;
  const navigate = useNavigate();
  const { step, setStep, restart, finish, leave } = useSteps(before, add);
  const place = usePasskeyPlace();
  const hasReason = step.name === 'start' && step.reason !== null;
  useHold(step.name === 'lost' || hasReason ? 'notice' : null);
  const hasRight = factor.setupUntil !== null;
  const passkeyStep = (options: NewPasskeyOptions | null) => (
    <PasskeyStep
      options={options}
      onMade={(codes) => finish('passkey', codes)}
      onRestart={restart}
      onLeave={leave}
    />
  );
  switch (step.name) {
    case 'scan':
      return (
        <ScanStep
          started={step.started}
          onCodes={(codes) => finish('app', codes)}
          onRestart={restart}
        />
      );
    case 'passkey':
      return passkeyStep(step.options);
    case 'codes':
      return <RecoveryCodes codes={step.codes} onDone={leave} />;
    case 'lost':
      return <LostDevice onDone={leave} />;
    case 'start':
      break;
  }
  const start = () => {
    if (!hasRight && factor.state === 'none') return <NeedsLink onLeave={leave} />;
    const cantProve = !hasRight && factor.state === 'stuck';
    const next = cantProve ? add : nextStep(add, place);
    if (next === 'wait') return <LaterButton onLeave={leave} />;
    if (next === 'choose') {
      const pick = (kind: Kind) => void navigate({ to: '/second-factor', search: { add: kind } });
      return <ChooseStep onPick={pick} onLeave={leave} />;
    }
    if (add === 'app') {
      const scan = (started: StartedSetup) => setStep({ name: 'scan', started });
      return <AppStart factor={factor} onStarted={scan} onLeave={leave} />;
    }
    if (hasRight) return passkeyStep(null);
    return (
      <PasskeyStart
        onOptions={(options) => setStep({ name: 'passkey', options })}
        onLeave={leave}
      />
    );
  };
  return (
    <>
      {step.reason === null ? null : (
        <p role="alert" className="mb-4 text-destructive text-sm">
          {step.reason}
        </p>
      )}
      {start()}
    </>
  );
}

export function SecondFactorPage() {
  const client = useApiClient();
  const factor = useQuery(meQuery(client)).data?.secondFactor;
  // What the account had when the page opened: finishing the setup changes it under the page.
  const [before, setBefore] = useState(factor);
  const { add } = route.useSearch();
  const hasSignedUp = useLocation({ select: ({ state }) => state.hasSignedUp === true });
  if (before === undefined) {
    if (factor !== undefined) setBefore(factor);
    return null;
  }
  // Going back in the browser can open this page again after the person has set up a way to sign in.
  if (hasSignedUp && before.state !== 'none') return <Navigate to="/" replace />;
  const isFresh = hasSignedUp && factor?.state === 'none';
  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{isFresh ? m.sign_up_done() : titleOf(add, before)}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isFresh ? <p className="mb-4 text-sm">{m.sign_up_done_body()}</p> : null}
          <Steps before={before} add={add} />
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
