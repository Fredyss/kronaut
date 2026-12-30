import { Button, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { useState } from 'react';
import type { Me } from '../../base/api/me.ts';
import { m } from '../../i18n/settings.ts';
import { MailLink } from './mail-link.tsx';
import { Panel, SetUpLinkTo } from './panel.tsx';
import { PasskeyRows } from './passkey-rows.tsx';
import { ProofForm } from './proof-form.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import { type Codes, proofProblem, useRemoveApp, useRenewCodes } from './requests.ts';

type Factor = Me['secondFactor'];

function RenewForm({ onCodes, onClose }: { onCodes(codes: Codes): void; onClose(): void }) {
  const renew = useRenewCodes(onCodes);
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

interface RemoveFormProps {
  readonly isLast: boolean;
  onRemoved(codes: Codes): void;
  onClose(): void;
}

function RemoveForm({ isLast, onRemoved, onClose }: RemoveFormProps) {
  const remove = useRemoveApp((codes) => {
    toast(m.factor_removed());
    onClose();
    onRemoved(codes);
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
      <p className="text-sm">{isLast ? m.factor_remove_body() : m.factor_remove_beside()}</p>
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

interface RowsProps {
  readonly factor: Factor;
  onCodes(codes: Codes): void;
}

function RemoveRow({ factor, onCodes }: RowsProps) {
  const [open, setOpen] = useState(false);
  const { counting, stale } = factor.passkeys;
  if (factor.needed && counting === 0) {
    return (
      <Panel>
        <p className="text-muted-foreground text-sm">{m.factor_needed()}</p>
      </Panel>
    );
  }
  const isLast = counting + stale === 0;
  if (open) {
    return (
      <Panel>
        <RemoveForm isLast={isLast} onRemoved={onCodes} onClose={() => setOpen(false)} />
      </Panel>
    );
  }
  return (
    <SettingsRow label={isLast ? m.factor_remove_label() : m.factor_remove_beside_label()}>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {m.factor_remove()}
      </Button>
    </SettingsRow>
  );
}

function CodesRow({ factor, onCodes }: RowsProps) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <Panel>
        <RenewForm onCodes={onCodes} onClose={() => setOpen(false)} />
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

function PresentRows({ factor, onCodes }: RowsProps) {
  const { totp } = factor;
  return (
    <>
      <PasskeyRows factor={factor} onRemoved={onCodes} />
      <SettingsRow label={m.factor_app()} description={appText(totp)}>
        <SetUpLinkTo add="app" label={totp === 'none' ? m.factor_set_up() : m.factor_replace()} />
      </SettingsRow>
      {totp === 'none' ? null : <RemoveRow factor={factor} onCodes={onCodes} />}
      <CodesRow factor={factor} onCodes={onCodes} />
    </>
  );
}

export function SecondFactorCard({ factor }: { readonly factor: Factor }) {
  // Held here, because the row whose change made them can be gone when they arrive.
  const [codes, setCodes] = useState<Codes>(null);
  const content = () => {
    if (codes !== null) {
      return (
        <Panel>
          <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
        </Panel>
      );
    }
    if (factor.state === 'none') return <AbsentRows setupUntil={factor.setupUntil} />;
    return <PresentRows factor={factor} onCodes={setCodes} />;
  };
  return <SettingsCard title={m.factor_card_title()}>{content()}</SettingsCard>;
}
