import { SettingsCard } from '@kronaut/ui';
import { m as integrationsText } from '../../i18n/integrations.ts';

export function McpAddress({ workspaceId }: { readonly workspaceId: string }) {
  const address = `${window.location.origin}/v1/workspaces/${workspaceId}/mcp`;
  return (
    <SettingsCard title={integrationsText.integrations_api_keys_mcp_title()}>
      <div className="flex flex-col gap-2 px-6 py-4">
        <p className="text-muted-foreground text-sm">
          {integrationsText.integrations_api_keys_mcp_hint()}
        </p>
        <code className="break-all font-mono text-sm">{address}</code>
      </div>
    </SettingsCard>
  );
}
