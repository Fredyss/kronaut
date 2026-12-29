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

export function appBadge({ instanceApp }: ProviderAppState): { tone: Tone; text: string } {
  const { tone, text } = STATUSES[instanceApp];
  return { tone, text: text() };
}
