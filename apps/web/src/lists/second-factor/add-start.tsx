import { Button } from '@kronaut/ui';
import type { Me } from '../../base/api/me.ts';
import { m } from '../../i18n/account.ts';
import type { Proof } from '../../records/auth/second-factor.ts';
import { addConflict, type NewPasskeyOptions, useNewPasskeyOptions } from './passkey-requests.ts';
import { ProofForm } from './proof-form.tsx';
import { proofProblem, type StartedSetup, useStart } from './requests.ts';

interface AppStartProps {
  readonly factor: Me['secondFactor'];
  onStarted(started: StartedSetup): void;
  onLeave(): void;
}

export function AppStart({ factor, onStarted, onLeave }: AppStartProps) {
  const start = useStart();
  const problem = proofProblem(start.error);
  // On the call, so that a late answer can't replace a later step.
  const begin = (proof: Proof | null) => start.mutate(proof, { onSuccess: onStarted });
  const replaces = factor.totp !== 'none';
  if (factor.setupUntil === null) {
    return (
      <ProofForm
        submitLabel={m.factor_continue()}
        pending={start.isPending}
        problem={problem}
        onSubmit={begin}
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
      <Button type="button" disabled={start.isPending} onClick={() => begin(null)}>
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
  const start = useNewPasskeyOptions();
  return (
    <ProofForm
      submitLabel={m.factor_continue()}
      pending={start.isPending}
      problem={addConflict(start.error) ?? proofProblem(start.error)}
      onSubmit={(proof) => start.mutate(proof, { onSuccess: onOptions })}
      onCancel={onLeave}
    >
      <p className="text-sm">{m.factor_prove_passkey()}</p>
    </ProofForm>
  );
}
