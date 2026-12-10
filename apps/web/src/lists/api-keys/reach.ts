import { m as integrationsText } from '../../i18n/integrations.ts';

export interface Reach {
  readonly resourceScope: 'workspace' | 'restricted';
  readonly access: {
    readonly brandIds: readonly string[];
    readonly accountIds: readonly string[];
  } | null;
}

export function reachText(reach: Reach, list: Intl.ListFormat): string {
  if (reach.resourceScope === 'workspace' || reach.access === null) {
    return integrationsText.integrations_api_keys_whole_workspace();
  }
  const { brandIds, accountIds } = reach.access;
  const parts = [
    brandIds.length === 0
      ? null
      : integrationsText.integrations_api_keys_brand_count({ count: brandIds.length }),
    accountIds.length === 0
      ? null
      : integrationsText.integrations_api_keys_channel_count({ count: accountIds.length }),
  ].filter((part) => part !== null);
  return parts.length === 0
    ? integrationsText.integrations_api_keys_restricted_nothing()
    : integrationsText.integrations_api_keys_restricted({ reach: list.format(parts) });
}
