import { Button, Card, CardContent, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { m as common } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/settings.ts';
import { AuthLayout } from '../../records/auth/auth-layout.tsx';
import { MailLink } from './mail-link.tsx';
import { ProofForm } from './proof-form.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import { proofProblem, type StartedSetup, useStart } from './requests.ts';
import { ScanStep } from './scan-step.tsx';

interface StartStepProps {
  readonly factor: Me['secondFactor'];
  onStarted(started: StartedSetup): void;
  onLeave(): void;
}

function StartStep({ factor, onStarted, onLeave }: StartStepProps) {
  const start = useStart(onStarted);
  const problem = proofProblem(start.error);
  const replaces = factor.totp !== 'none';
  if (factor.setupUntil === null && replaces) {
    return (
      <ProofForm
        submitLabel={m.factor_continue()}
        pending={start.isPending}
        problem={problem}
        onSubmit={(proof) => start.mutate(proof)}
        onCancel={onLeave}
      >
        <p className="text-sm">{m.factor_replace_body()}</p>
      </ProofForm>
    );
  }
  if (factor.setupUntil === null && factor.state === 'stuck') {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm">{common.reauth_passkey_stale()}</p>
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={onLeave}>
          {m.factor_later()}
        </Button>
      </div>
    );
  }
  if (factor.setupUntil === null) {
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
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm">{replaces ? m.factor_replace_right() : m.factor_intro()}</p>
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <Button type="button" disabled={start.isPending} onClick={() => start.mutate(null)}>
        {m.factor_continue()}
      </Button>
      <Button type="button" variant="ghost" onClick={onLeave}>
        {m.factor_later()}
      </Button>
    </div>
  );
}

type Step =
  | { readonly name: 'start'; readonly expired: boolean }
  | { readonly name: 'scan'; readonly started: StartedSetup }
  | { readonly name: 'codes'; readonly codes: readonly string[] };

export function SecondFactorPage() {
  const client = useApiClient();
  const factor = useQuery(meQuery(client)).data?.secondFactor;
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>({ name: 'start', expired: false });
  const [replaces] = useState(factor !== undefined && factor.totp !== 'none');
  const leave = () => void navigate({ to: replaces ? '/settings/account' : '/', replace: true });
  if (factor === undefined) return null;
  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{replaces ? m.factor_replace_title() : m.factor_title()}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {step.name === 'start' && step.expired ? (
            <p role="alert" className="mb-4 text-destructive text-sm">
              {m.factor_setup_expired()}
            </p>
          ) : null}
          {step.name === 'start' ? (
            <StartStep
              factor={factor}
              onStarted={(started) => setStep({ name: 'scan', started })}
              onLeave={leave}
            />
          ) : null}
          {step.name === 'scan' ? (
            <ScanStep
              started={step.started}
              onCodes={(codes) => setStep({ name: 'codes', codes })}
              onExpired={() => setStep({ name: 'start', expired: true })}
            />
          ) : null}
          {step.name === 'codes' ? <RecoveryCodes codes={step.codes} onDone={leave} /> : null}
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
