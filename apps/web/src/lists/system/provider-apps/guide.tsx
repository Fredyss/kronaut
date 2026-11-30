import type { ReactNode } from 'react';
import { useDateFormat } from '../../../base/locale/format.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import { m as systemText } from '../../../i18n/system.ts';
import { Muted } from '../status-badge.tsx';
import { CopyButton } from './copy-button.tsx';
import type { ProviderAppState } from './queries.ts';
import { guideShowsCallback, guideSteps } from './steps.ts';

type SetupCaveatKind = ProviderAppState['setupCaveats'][number]['kind'];

const CAVEATS: Readonly<Record<SetupCaveatKind, () => string>> = {
  app_review: () => systemText.system_guide_caveat_app_review(),
  business_verification: () => systemText.system_guide_caveat_business_verification(),
  paid_usage: () => systemText.system_guide_caveat_paid_usage(),
  test_mode_token_expiry: () => systemText.system_guide_caveat_test_mode_token_expiry(),
  legal_entity: () => systemText.system_guide_caveat_legal_entity(),
  login_availability: () => systemText.system_guide_caveat_login_availability(),
  trial_access: () => systemText.system_guide_caveat_trial_access(),
};

function Block({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

function CopyableCode({
  label,
  code,
  hint,
  copyLabel,
}: {
  readonly label: string;
  readonly code: string;
  readonly hint?: string;
  readonly copyLabel: string;
}) {
  return (
    <Block>
      <p className="font-medium">{label}</p>
      <code className="break-all rounded bg-muted px-2 py-1 font-mono text-xs">{code}</code>
      {hint === undefined ? null : <Muted>{hint}</Muted>}
      <CopyButton text={code} label={copyLabel} />
    </Block>
  );
}

function Scopes({ scopes }: { readonly scopes: ProviderAppState['scopes'] }) {
  if (scopes === null || scopes.length === 0) return null;
  return (
    <Block>
      <p className="font-medium">{systemText.system_guide_scopes()}</p>
      <ul className="flex flex-wrap gap-1">
        {scopes.map((scope) => (
          <li key={scope}>
            <code className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {scope}
            </code>
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Caveats({ caveats }: { readonly caveats: ProviderAppState['setupCaveats'] }) {
  const date = useDateFormat();
  if (caveats.length === 0) return null;
  return (
    <Block>
      <p className="font-medium">{systemText.system_guide_caveats()}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {caveats.map((caveat) => (
          <li key={caveat.kind}>
            <p>{CAVEATS[caveat.kind]()}</p>
            <Muted>{systemText.system_guide_caveat_checked({ date: date(caveat.checked) })}</Muted>
          </li>
        ))}
      </ul>
    </Block>
  );
}

export function ProviderGuide({ app }: { readonly app: ProviderAppState }): ReactNode {
  const steps = guideSteps(app.provider, new URL(app.callbackUrl).origin);
  if (steps === null) return null;
  return (
    <section
      aria-label={providerUi(app.provider).name()}
      className="flex flex-col gap-4 px-6 pb-4 text-sm"
    >
      <h4 className="font-medium">{systemText.system_guide_steps_title()}</h4>
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {guideShowsCallback(app.provider) ? (
        <CopyableCode
          label={systemText.system_guide_callback()}
          code={app.callbackUrl}
          copyLabel={systemText.system_guide_copy_callback()}
        />
      ) : null}
      <Scopes scopes={app.scopes} />
      <Caveats caveats={app.setupCaveats} />
      <CopyableCode
        label={systemText.system_guide_command()}
        code={app.command}
        hint={systemText.system_guide_command_hint()}
        copyLabel={systemText.system_guide_copy_command()}
      />
    </section>
  );
}
