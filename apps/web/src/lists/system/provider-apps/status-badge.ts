import { m as systemText } from '../../../i18n/system.ts';
import type { Tone } from '../status-badge.tsx';
import type { ProviderAppState } from './queries.ts';

const STATUSES: Readonly<Record<ProviderAppState['instanceApp'], { tone: Tone; text(): string }>> =
  {
    active: { tone: 'ok', text: () => systemText.system_provider_app_active() },
    misconfigured: { tone: 'bad', text: () => systemText.system_provider_app_misconfigured() },
    disabled: { tone: 'warn', text: () => systemText.system_provider_app_disabled() },
    none: { tone: 'neutral', text: () => systemText.system_provider_app_none() },
  };

export function connectable({ instanceApp, signingKeyReady }: ProviderAppState): boolean {
  return instanceApp === 'active' && signingKeyReady;
}

export function appBadge(app: ProviderAppState): { tone: Tone; text: string } {
  if (app.instanceApp === 'active' && !app.signingKeyReady)
    return { tone: 'warn', text: systemText.system_provider_app_unfinished() };
  const { tone, text } = STATUSES[app.instanceApp];
  return { tone, text: text() };
}
