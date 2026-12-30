import type { ReactNode } from 'react';
import { m as systemText } from '../../../i18n/system.ts';
import { CopyableCode } from './copyable-code.tsx';
import type { ProviderAppState } from './queries.ts';

function Repair({
  title,
  text,
  command = null,
  hint = systemText.system_guide_command_hint(),
}: {
  readonly title: string;
  readonly text: string;
  readonly command?: string | null;
  readonly hint?: string;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2 px-6 py-4 text-sm">
      <h4 className="font-medium">{title}</h4>
      <p>{text}</p>
      {command === null ? null : (
        <CopyableCode
          code={command}
          hint={hint}
          copyLabel={systemText.system_guide_copy_command()}
        />
      )}
    </section>
  );
}

export function AppRepair({ app }: { readonly app: ProviderAppState }): ReactNode {
  const title = systemText.system_repair_title();
  if (app.instanceApp === 'active' && !app.signingKeyReady)
    return <Repair title={title} text={systemText.system_repair_key()} />;
  if (app.instanceApp !== 'misconfigured') return null;
  const command = app.replaceSecretCommand;
  const text =
    command === null ? systemText.system_repair_address() : systemText.system_repair_secret();
  return <Repair title={title} text={text} command={command} />;
}

export function ReplaceSecret({ app }: { readonly app: ProviderAppState }): ReactNode {
  const command = app.replaceSecretCommand;
  if (app.instanceApp !== 'active' || command === null) return null;
  return (
    <Repair
      title={systemText.system_secret_title()}
      text={systemText.system_secret_hint()}
      command={command}
    />
  );
}

export function RemoveApp({ app }: { readonly app: ProviderAppState }): ReactNode {
  if (app.instanceApp === 'none') return null;
  return (
    <Repair
      title={systemText.system_remove_title()}
      text={systemText.system_remove_hint()}
      command={app.removeCommand}
      hint={systemText.system_guide_command_folder()}
    />
  );
}
