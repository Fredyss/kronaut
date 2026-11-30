import { SettingsCard } from '@kronaut/ui';
import { useDateFormat } from '../../base/locale/format.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m as systemText } from '../../i18n/system.ts';
import type { SystemStatus } from './status.ts';
import { Muted, StatusRow, type Tone } from './status-badge.tsx';

type ApiVersion = SystemStatus['apiVersions'][number];

const LEVELS: Readonly<Record<ApiVersion['level'], { tone: Tone; text(): string }>> = {
  ok: { tone: 'ok', text: () => systemText.system_ok() },
  warn: { tone: 'warn', text: () => systemText.system_api_warn() },
  critical: { tone: 'bad', text: () => systemText.system_api_critical() },
};

function daysText(daysLeft: number): string {
  return daysLeft < 0
    ? systemText.system_api_ended()
    : systemText.system_api_days_left({ count: daysLeft });
}

function ApiVersionRow({ version }: { readonly version: ApiVersion }) {
  const date = useDateFormat();
  const level = LEVELS[version.level];
  const { sunsetOn, daysLeft } = version;
  return (
    <StatusRow
      title={providerUi(version.provider).name()}
      badges={[{ tone: level.tone, text: level.text() }]}
    >
      <p>{systemText.system_api_version({ version: version.version })}</p>
      <Muted>
        {sunsetOn === null
          ? systemText.system_api_no_sunset()
          : systemText.system_api_sunset({ date: date(sunsetOn) })}
      </Muted>
      {daysLeft === null ? null : <Muted>{daysText(daysLeft)}</Muted>}
    </StatusRow>
  );
}

export function ApiVersionsCard({ versions }: { readonly versions: SystemStatus['apiVersions'] }) {
  return (
    <SettingsCard title={systemText.system_api_title()}>
      {versions.map((version) => (
        <ApiVersionRow key={version.provider} version={version} />
      ))}
    </SettingsCard>
  );
}
