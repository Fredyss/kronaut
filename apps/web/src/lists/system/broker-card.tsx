import { SettingsCard } from '@kronaut/ui';
import { m as systemText } from '../../i18n/system.ts';
import type { SystemStatus } from './status.ts';
import { Muted, StatusRow, type Tone } from './status-badge.tsx';

type Broker = SystemStatus['broker'];

const LOG_COMMAND = 'docker compose logs broker';

function badgeOf(broker: Broker): { tone: Tone; text: string } {
  switch (broker) {
    case 'ok':
      return { tone: 'ok', text: systemText.system_ok() };
    case 'unreachable':
      return { tone: 'bad', text: systemText.system_broker_unreachable() };
    case 'not_answering':
      return { tone: 'bad', text: systemText.system_broker_not_answering() };
    default: {
      const unreachable: never = broker;
      return unreachable;
    }
  }
}

export function BrokerCard({ broker }: { readonly broker: Broker }) {
  return (
    <SettingsCard title={systemText.system_broker_title()}>
      <StatusRow title={systemText.system_broker_about()} badges={[badgeOf(broker)]}>
        {broker === 'ok' ? null : (
          <Muted>{systemText.system_broker_fix({ command: LOG_COMMAND })}</Muted>
        )}
      </StatusRow>
    </SettingsCard>
  );
}
