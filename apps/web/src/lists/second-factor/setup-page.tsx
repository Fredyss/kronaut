import { Button, Card, CardContent, CardHeader, CardTitle, toast } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { m } from '../../i18n/account.ts';
import { AuthLayout } from '../../records/auth/auth-layout.tsx';
import { AppStart, PasskeyStart } from './add-start.tsx';
import { ChooseStep, type Kind, LaterButton, nextStep, usePasskeyPlace } from './choose-step.tsx';
import { MailLink } from './mail-link.tsx';
import type { NewPasskeyOptions } from './passkey-requests.ts';
import { PasskeyStep } from './passkey-step.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import type { Codes, StartedSetup } from './requests.ts';
import { ScanStep } from './scan-step.tsx';

const route = getRouteApi('/signed-in/second-factor');

type Step =
  | { readonly name: 'start'; readonly expired: boolean }
  | { readonly name: 'scan'; readonly started: StartedSetup }
  | { readonly name: 'passkey'; readonly options: NewPasskeyOptions }
  | { readonly name: 'codes'; readonly codes: readonly string[] }
  | { readonly name: 'lost' };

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

function Steps({ before }: { readonly before: Me['secondFactor'] }) {
  const client = useApiClient();
  const factor = useQuery(meQuery(client)).data?.secondFactor ?? before;
  const navigate = useNavigate();
  const { add } = route.useSearch();
  const [step, setStep] = useState<Step>({ name: 'start', expired: false });
  const place = usePasskeyPlace();
  const hasRight = factor.setupUntil !== null;
  const leave = () =>
    void navigate({ to: before.state === 'none' ? '/' : '/settings/account', replace: true });
  const expired = () => setStep({ name: 'start', expired: true });
  const finish = (codes: Codes) => {
    if (codes !== null) return setStep({ name: 'codes', codes });
    if (before.setupUntil !== null) return setStep({ name: 'lost' });
    toast(add === 'app' ? m.factor_app_added() : m.passkey_added());
    return leave();
  };
  const passkeyStep = (options: NewPasskeyOptions | null) => (
    <PasskeyStep options={options} onMade={finish} onExpired={expired} onLeave={leave} />
  );
  switch (step.name) {
    case 'scan':
      return <ScanStep started={step.started} onCodes={finish} onExpired={expired} />;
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
      {step.expired ? (
        <p role="alert" className="mb-4 text-destructive text-sm">
          {m.factor_setup_expired()}
        </p>
      ) : null}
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
  if (before === undefined) {
    if (factor !== undefined) setBefore(factor);
    return null;
  }
  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{titleOf(add, before)}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Steps before={before} />
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
