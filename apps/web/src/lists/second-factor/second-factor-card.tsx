import { Button, buttonVariants, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import type { Me } from '../../base/api/me.ts';
import { m } from '../../i18n/settings.ts';
import { MailLink } from './mail-link.tsx';
import { ProofForm } from './proof-form.tsx';
import { RecoveryCodes } from './recovery-codes.tsx';
import { proofProblem, useRemove, useRenewCodes } from './requests.ts';

type Factor = Me['secondFactor'];

function Panel({ children }: { readonly children: ReactNode }) {
  return <div className="px-6 py-4">{children}</div>;
}

function SetupLinkTo({ label }: { readonly label: string }) {
  return (
    <Link to="/second-factor" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
      {label}
    </Link>
  );
}

function RenewForm({ onClose }: { onClose(): void }) {
  const [codes, setCodes] = useState<readonly string[] | null>(null);
  const renew = useRenewCodes(setCodes);
  if (codes !== null) return <RecoveryCodes codes={codes} onDone={onClose} />;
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

function RemoveForm({ onClose }: { onClose(): void }) {
  const remove = useRemove(() => {
    toast(m.factor_removed());
    onClose();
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
      <p className="text-sm">{m.factor_remove_body()}</p>
    </ProofForm>
  );
}

function AbsentRows({ setupUntil }: { readonly setupUntil: string | null }) {
  if (setupUntil !== null) {
    return (
      <SettingsRow label={m.factor_app()} description={m.factor_app_none()}>
        <SetupLinkTo label={m.factor_set_up()} />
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

function PresentRows({ factor }: { readonly factor: Factor }) {
  const [open, setOpen] = useState<'renew' | 'remove' | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <SettingsRow
        label={m.factor_app()}
        description={factor.totp === 'on' ? m.factor_app_on() : m.factor_app_off()}
      >
        <SetupLinkTo label={m.factor_replace()} />
      </SettingsRow>
      {open === 'renew' ? (
        <Panel>
          <RenewForm onClose={close} />
        </Panel>
      ) : (
        <SettingsRow
          label={m.factor_codes()}
          description={m.factor_codes_left({ count: factor.recoveryCodesLeft })}
        >
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen('renew')}>
            {m.factor_renew()}
          </Button>
        </SettingsRow>
      )}
      {open === 'remove' ? (
        <Panel>
          <RemoveForm onClose={close} />
        </Panel>
      ) : (
        <RemoveRow needed={factor.needed} onOpen={() => setOpen('remove')} />
      )}
    </>
  );
}

function RemoveRow({ needed, onOpen }: { readonly needed: boolean; onOpen(): void }) {
  if (needed) {
    return (
      <Panel>
        <p className="text-muted-foreground text-sm">{m.factor_needed()}</p>
      </Panel>
    );
  }
  return (
    <SettingsRow label={m.factor_remove_label()}>
      <Button type="button" size="sm" variant="outline" onClick={onOpen}>
        {m.factor_remove()}
      </Button>
    </SettingsRow>
  );
}

export function SecondFactorCard({ factor }: { readonly factor: Factor }) {
  return (
    <SettingsCard title={m.factor_card_title()}>
      {factor.totp === 'none' ? (
        <AbsentRows setupUntil={factor.setupUntil} />
      ) : (
        <PresentRows factor={factor} />
      )}
    </SettingsCard>
  );
}
