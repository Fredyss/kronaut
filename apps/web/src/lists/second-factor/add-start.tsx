import { Button } from '@kronaut/ui';
import { errorCode } from '../../base/api/errors.ts';
import type { Me } from '../../base/api/me.ts';
import { m } from '../../i18n/settings.ts';
import { type NewPasskeyOptions, useNewPasskeyOptions } from './passkey-requests.ts';
import { ProofForm } from './proof-form.tsx';
import { proofProblem, type StartedSetup, useStart } from './requests.ts';

interface AppStartProps {
  readonly factor: Me['secondFactor'];
  onStarted(started: StartedSetup): void;
  onLeave(): void;
}

export function AppStart({ factor, onStarted, onLeave }: AppStartProps) {
  const start = useStart(onStarted);
  const problem = proofProblem(start.error);
  const replaces = factor.totp !== 'none';
  if (factor.setupUntil === null) {
    return (
      <ProofForm
        submitLabel={m.factor_continue()}
        pending={start.isPending}
        problem={problem}
        onSubmit={(proof) => start.mutate(proof)}
        onCancel={onLeave}
      >
        <p className="text-sm">{replaces ? m.factor_replace_body() : m.factor_prove_app()}</p>
      </ProofForm>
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

interface PasskeyStartProps {
  onOptions(options: NewPasskeyOptions): void;
  onLeave(): void;
}

export function PasskeyStart({ onOptions, onLeave }: PasskeyStartProps) {
  const start = useNewPasskeyOptions(onOptions);
  const isLimit = start.error !== null && errorCode(start.error) === 'conflict';
  return (
    <ProofForm
      submitLabel={m.factor_continue()}
      pending={start.isPending}
      problem={isLimit ? m.passkey_limit() : proofProblem(start.error)}
      onSubmit={(proof) => start.mutate(proof)}
      onCancel={onLeave}
    >
      <p className="text-sm">{m.factor_prove_passkey()}</p>
    </ProofForm>
  );
}
