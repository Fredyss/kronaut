import { Button, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { useState } from 'react';
import type { Me } from '../../base/api/me.ts';
import { wasInterrupted } from '../../base/api/session-change.ts';
import { useHold } from '../../base/ui/use-stay.ts';
import { m } from '../../i18n/account.ts';
import type { Codes, OnChanged } from './factor-change.ts';
import { MailLink } from './mail-link.tsx';
import { Panel, SetUpLinkTo } from './panel.tsx';
import { PasskeyRows } from './passkey-rows.tsx';
import { ProofForm } from './proof-form.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import { proofProblem, useRemoveApp, useRenewCodes } from './requests.ts';
import { AfterRemoval, whatIsLeft } from './what-is-left.tsx';

type Factor = Me['secondFactor'];

interface FormProps extends OnChanged<Codes> {
  onClose(): void;
}

function RenewForm({ onCodes, onLost, onClose }: FormProps) {
  const renew = useRenewCodes({ onCodes, onLost });
  return (
    <ProofForm
      submitLabel={m.factor_renew()}
      pending={renew.isPending}
      problem={proofProblem(renew.error)}
      onSubmit={(proof) => renew.mutate(proof)}
      onCancel={onClose}
    >
      <p className="text-sm">{m.factor_renew_body()}</p>
    </ProofForm>
  );
}

interface RemoveFormProps extends FormProps {
  readonly left: Factor['state'];
}

function RemoveForm({ left, onCodes, onLost, onClose }: RemoveFormProps) {
  const remove = useRemoveApp({
    onCodes: (codes) => {
      toast(m.factor_removed());
      onClose();
      onCodes(codes);
    },
    onLost,
  });
  return (
    <ProofForm
      submitLabel={m.factor_remove()}
      tone="destructive"
      pending={remove.isPending}
      problem={proofProblem(remove.error)}
      onSubmit={(proof) => remove.mutate(proof)}
      onCancel={onClose}
    >
      <AfterRemoval left={left} none={m.factor_remove_body()} other={m.factor_remove_beside()} />
    </ProofForm>
  );
}

function AbsentRows({ setupUntil }: { readonly setupUntil: string | null }) {
  if (setupUntil !== null) {
    return (
      <SettingsRow label={m.factor_title()} description={m.factor_app_none()}>
        <SetUpLinkTo label={m.factor_set_up()} />
      </SettingsRow>
    );
  }
  return (
    <Panel>
      <div className="flex flex-col gap-3">
        <p className="text-sm">{m.factor_app_none()}</p>
        <p className="text-muted-foreground text-sm">{m.factor_link_why()}</p>
        <MailLink />
      </div>
    </Panel>
  );
}

interface RowsProps extends OnChanged<Codes> {
  readonly factor: Factor;
}

function RemoveRow({ factor, ...changed }: RowsProps) {
  const [open, setOpen] = useState(false);
  if (factor.needed && factor.passkeys.counting === 0) {
    return (
      <Panel>
        <p className="text-muted-foreground text-sm">{m.factor_needed()}</p>
      </Panel>
    );
  }
  const left = whatIsLeft('none', factor.passkeys);
  if (open) {
    return (
      <Panel>
        <RemoveForm left={left} {...changed} onClose={() => setOpen(false)} />
      </Panel>
    );
  }
  return (
    <SettingsRow label={left === 'none' ? m.factor_remove_label() : m.factor_remove_beside_label()}>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {m.factor_remove()}
      </Button>
    </SettingsRow>
  );
}

function CodesRow({ factor, ...changed }: RowsProps) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <Panel>
        <RenewForm {...changed} onClose={() => setOpen(false)} />
      </Panel>
    );
  }
  return (
    <SettingsRow
      label={m.factor_codes()}
      description={m.factor_codes_left({ count: factor.recoveryCodesLeft })}
    >
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {m.factor_renew()}
      </Button>
    </SettingsRow>
  );
}

function appText(totp: Factor['totp']): string {
  if (totp === 'none') return m.factor_app_absent();
  return totp === 'on' ? m.factor_app_on() : m.factor_app_off();
}

function PresentRows({ factor, ...changed }: RowsProps) {
  const { totp } = factor;
  return (
    <>
      <PasskeyRows factor={factor} {...changed} />
      <SettingsRow label={m.factor_app()} description={appText(totp)}>
        <SetUpLinkTo add="app" label={totp === 'none' ? m.factor_set_up() : m.factor_replace()} />
      </SettingsRow>
      {totp === 'none' ? null : <RemoveRow factor={factor} {...changed} />}
      <CodesRow factor={factor} {...changed} />
    </>
  );
}

export function SecondFactorCard({ factor }: { readonly factor: Factor }) {
  // Both are held here, because the row whose change made them can be gone when the answer is there.
  const [codes, setCodes] = useState<Codes>(null);
  const [isUnsure, setIsUnsure] = useState(() => wasInterrupted('factor'));
  useHold(isUnsure ? 'notice' : null);
  const onCodes = (made: Codes) => {
    setIsUnsure(false);
    setCodes(made);
  };
  const content = () => {
    if (codes !== null) {
      return (
        <Panel>
          <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
        </Panel>
      );
    }
    if (factor.state === 'none') return <AbsentRows setupUntil={factor.setupUntil} />;
    return <PresentRows factor={factor} onCodes={onCodes} onLost={() => setIsUnsure(true)} />;
  };
  return (
    <SettingsCard title={m.factor_card_title()}>
      {isUnsure ? (
        <Panel>
          <p role="alert" className="text-destructive text-sm">
            {m.factor_change_unsure()}
          </p>
        </Panel>
      ) : null}
      {content()}
    </SettingsCard>
  );
}
