import type { ReactNode } from 'react';
import { useDateFormat } from '../../../base/locale/format.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import { m as systemText } from '../../../i18n/system.ts';
import { Muted } from '../status-badge.tsx';
import { Block, CopyableCode } from './copyable-code.tsx';
import { developerSite } from './developer-sites.ts';
import type { ProviderAppState } from './queries.ts';
import { guideSteps } from './steps.ts';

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

function DeveloperSite({ provider }: { readonly provider: string }) {
  const site = developerSite(provider);
  if (site === undefined) return null;
  return (
    <a
      href={site.url}
      target="_blank"
      rel="noreferrer"
      className="self-start underline underline-offset-4"
    >
      {systemText.system_guide_open_site({ site: site.name })}
    </a>
  );
}

export function ProviderGuide({ app }: { readonly app: ProviderAppState }): ReactNode {
  const steps = guideSteps(app);
  if (steps === null) return null;
  return (
    <section
      aria-label={providerUi(app.provider).name()}
      className="flex flex-col gap-4 px-6 py-4 text-sm"
    >
      <Caveats caveats={app.setupCaveats} />
      <h4 className="font-medium">{systemText.system_guide_steps_title()}</h4>
      <DeveloperSite provider={app.provider} />
      <ol className="flex list-decimal flex-col gap-1 pl-5 [overflow-wrap:anywhere]">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {app.callbackUrl === null ? null : (
        <CopyableCode
          label={systemText.system_guide_callback()}
          code={app.callbackUrl}
          copyLabel={systemText.system_guide_copy_callback()}
        />
      )}
      <Scopes scopes={app.scopes} />
      <CopyableCode
        label={systemText.system_guide_command()}
        code={app.command}
        hint={
          app.replaceSecretCommand === null
            ? systemText.system_guide_command_folder()
            : systemText.system_guide_command_hint()
        }
        copyLabel={systemText.system_guide_copy_command()}
      />
    </section>
  );
}
