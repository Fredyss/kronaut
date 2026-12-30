import { Button, SettingsCard, toast } from '@kronaut/ui';
import { type ReactNode, useState } from 'react';
import { m as integrationsText } from '../../i18n/integrations.ts';
import {
  AGENT_CLIENTS,
  type AgentClient,
  agentConfig,
  claudeConnectorLink,
  isSignInClient,
  type KeyClient,
} from './agent-config.ts';

const CLIENT_NAME: Record<AgentClient, () => string> = {
  claude_code: integrationsText.integrations_agent_claude_code,
  claude_app: integrationsText.integrations_agent_claude_app,
  claude_desktop: integrationsText.integrations_agent_claude_desktop,
  chatgpt: integrationsText.integrations_agent_chatgpt,
  gemini: integrationsText.integrations_agent_gemini,
  grok_app: integrationsText.integrations_agent_grok_app,
  cursor: integrationsText.integrations_agent_cursor,
  codex: integrationsText.integrations_agent_codex,
  hermes: integrationsText.integrations_agent_hermes,
  grok: integrationsText.integrations_agent_grok,
};

const CLIENT_HINT: Record<AgentClient, () => string> = {
  claude_code: integrationsText.integrations_agent_hint_claude_code,
  claude_app: integrationsText.integrations_agent_hint_claude_app,
  claude_desktop: integrationsText.integrations_agent_hint_claude_desktop,
  chatgpt: integrationsText.integrations_agent_hint_chatgpt,
  gemini: integrationsText.integrations_agent_hint_gemini,
  grok_app: integrationsText.integrations_agent_hint_grok_app,
  cursor: integrationsText.integrations_agent_hint_cursor,
  codex: integrationsText.integrations_agent_hint_codex,
  hermes: integrationsText.integrations_agent_hint_hermes,
  grok: integrationsText.integrations_agent_hint_grok,
};

const NOTE = 'text-muted-foreground text-sm';

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(integrationsText.integrations_agent_copied());
  } catch {
    toast(integrationsText.integrations_agent_copy_failed(), 'destructive');
  }
}

function ClientPicker({
  client,
  onChange,
}: {
  readonly client: AgentClient;
  readonly onChange: (client: AgentClient) => void;
}): ReactNode {
  return (
    <fieldset
      aria-label={integrationsText.integrations_agent_clients()}
      className="m-0 flex flex-wrap gap-2 border-0 p-0"
    >
      {AGENT_CLIENTS.map((option) => (
        <Button
          key={option}
          type="button"
          size="sm"
          variant={option === client ? 'default' : 'outline'}
          aria-pressed={option === client}
          onClick={() => onChange(option)}
        >
          {CLIENT_NAME[option]()}
        </Button>
      ))}
    </fieldset>
  );
}

function KeySetup({
  client,
  address,
}: {
  readonly client: KeyClient;
  readonly address: string;
}): ReactNode {
  const [cloudflare, setCloudflare] = useState(false);
  const config = agentConfig(client, { address, cloudflare });
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={cloudflare}
          onChange={(event) => setCloudflare(event.target.checked)}
        />
        {integrationsText.integrations_agent_cloudflare()}
      </label>
      <p className={NOTE}>{CLIENT_HINT[client]()}</p>
      <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm">
        <code>{config}</code>
      </pre>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => void copy(config)}
      >
        {integrationsText.integrations_agent_copy_config()}
      </Button>
      <p className={NOTE}>{integrationsText.integrations_agent_placeholder()}</p>
      <p className={NOTE}>{integrationsText.integrations_agent_upload()}</p>
    </>
  );
}

function AddToClaude({ address }: { readonly address: string }): ReactNode {
  return (
    <Button asChild size="sm" className="self-start">
      <a href={claudeConnectorLink(address)} target="_blank" rel="noopener noreferrer">
        {integrationsText.integrations_agent_add_to_claude()}
      </a>
    </Button>
  );
}

function SignInSetup({
  client,
  address,
}: {
  readonly client: AgentClient;
  readonly address: string;
}): ReactNode {
  return (
    <>
      <p className={NOTE}>{integrationsText.integrations_agent_sign_in_cloudflare()}</p>
      {client === 'claude_app' ? <AddToClaude address={address} /> : null}
      <p className={NOTE}>{CLIENT_HINT[client]()}</p>
      <p className={NOTE}>{integrationsText.integrations_agent_sign_in()}</p>
    </>
  );
}

export function McpAddress({ workspaceId }: { readonly workspaceId: string }) {
  const address = `${window.location.origin}/v1/workspaces/${workspaceId}/mcp`;
  const [client, setClient] = useState<AgentClient>('claude_code');
  return (
    <SettingsCard title={integrationsText.integrations_api_keys_mcp_title()}>
      <div className="flex flex-col gap-3 px-6 py-4">
        <p className={NOTE}>{integrationsText.integrations_api_keys_mcp_hint()}</p>
        <code className="break-all font-mono text-sm">{address}</code>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => void copy(address)}
        >
          {integrationsText.integrations_agent_copy_address()}
        </Button>
        <ClientPicker client={client} onChange={setClient} />
        {isSignInClient(client) ? (
          <SignInSetup client={client} address={address} />
        ) : (
          <KeySetup client={client} address={address} />
        )}
      </div>
    </SettingsCard>
  );
}
