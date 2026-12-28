import { m as integrationsText } from '../../i18n/integrations.ts';

interface Sponsored {
  readonly sponsorId: string;
  readonly sponsorName: string | null;
}

export function connectedBy(agent: Sponsored, userId: string | undefined): string {
  if (agent.sponsorId === userId) return integrationsText.integrations_connected_by_you();
  return agent.sponsorName === null
    ? integrationsText.integrations_connected_by_member()
    : integrationsText.integrations_connected_by({ name: agent.sponsorName });
}

export function createdBy(key: Sponsored, userId: string | undefined): string {
  if (key.sponsorId === userId) return integrationsText.integrations_api_keys_by_you();
  return key.sponsorName === null
    ? integrationsText.integrations_api_keys_by_member()
    : integrationsText.integrations_api_keys_by({ name: key.sponsorName });
}
