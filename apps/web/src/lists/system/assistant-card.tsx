import { SettingsCard } from '@kronaut/ui';
import { useDollarFormat, useMonthFormat } from '../../base/locale/format.ts';
import { m as systemText } from '../../i18n/system.ts';
import type { SystemStatus } from './status.ts';
import { Muted, StatusRow, type Tone } from './status-badge.tsx';

type AssistantMonth = NonNullable<SystemStatus['assistant']>;

const LEVELS: Readonly<Record<AssistantMonth['level'], { tone: Tone; text(): string }>> = {
  no_cap: { tone: 'warn', text: () => systemText.system_assistant_no_cap() },
  ok: { tone: 'ok', text: () => systemText.system_ok() },
  near: { tone: 'warn', text: () => systemText.system_assistant_cap_near() },
  reached: { tone: 'bad', text: () => systemText.system_assistant_cap_reached() },
};

export function AssistantCard({ assistant }: { readonly assistant: AssistantMonth }) {
  const dollars = useDollarFormat();
  const month = useMonthFormat()(assistant.month);
  const level = LEVELS[assistant.level];
  const spent = dollars(assistant.spentUsdMicros);
  return (
    <SettingsCard title={systemText.system_assistant_title()}>
      <StatusRow
        title={<code className="font-mono text-sm">{assistant.model}</code>}
        badges={[{ tone: level.tone, text: level.text() }]}
      >
        <p>
          {assistant.capUsdMicros === null
            ? systemText.system_assistant_spent_no_cap({ month, spent })
            : systemText.system_assistant_spent_of_cap({
                month,
                spent,
                cap: dollars(assistant.capUsdMicros),
              })}
        </p>
        <Muted>{systemText.system_assistant_counting()}</Muted>
      </StatusRow>
    </SettingsCard>
  );
}
