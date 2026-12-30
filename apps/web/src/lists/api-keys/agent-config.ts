const SIGN_IN_CLIENTS = ['claude_app', 'chatgpt', 'gemini', 'grok_app'] as const;
export const KEY_CLIENTS = [
  'claude_code',
  'claude_desktop',
  'cursor',
  'codex',
  'hermes',
  'grok',
] as const;

export type SignInClient = (typeof SIGN_IN_CLIENTS)[number];
export type KeyClient = (typeof KEY_CLIENTS)[number];
export type AgentClient = SignInClient | KeyClient;

export const AGENT_CLIENTS: readonly AgentClient[] = [
  'claude_code',
  'claude_app',
  'claude_desktop',
  'chatgpt',
  'gemini',
  'grok_app',
  'cursor',
  'codex',
  'hermes',
  'grok',
];

export function isSignInClient(client: AgentClient): client is SignInClient {
  return (SIGN_IN_CLIENTS as readonly AgentClient[]).includes(client);
}

export function claudeConnectorLink(address: string): string {
  const link = new URL('https://claude.ai/customize/connectors');
  link.searchParams.set('modal', 'add-custom-connector');
  link.searchParams.set('connectorName', 'Kronaut');
  link.searchParams.set('connectorUrl', address);
  return link.href;
}

export interface AgentConfigInput {
  readonly address: string;
  readonly cloudflare: boolean;
}

const KEY = '<your API key>';
const CF_ID = '<service token id>';
const CF_SECRET = '<service token secret>';

function claudeCode({ address, cloudflare }: AgentConfigInput): string {
  const lines = [
    `claude mcp add --transport http kronaut ${address}`,
    `  --header "Authorization: Bearer ${KEY}"`,
  ];
  if (cloudflare) {
    lines.push(`  --header "CF-Access-Client-Id: ${CF_ID}"`);
    lines.push(`  --header "CF-Access-Client-Secret: ${CF_SECRET}"`);
  }
  return lines.join(' \\\n');
}

function envRef(name: string): string {
  return `\${${name}}`;
}

function claudeDesktop({ address, cloudflare }: AgentConfigInput): string {
  const args = ['mcp-remote', address, '--header', `Authorization:${envRef('KRONAUT_AUTH')}`];
  const env: Record<string, string> = { KRONAUT_AUTH: `Bearer ${KEY}` };
  if (cloudflare) {
    args.push('--header', `CF-Access-Client-Id:${envRef('CF_ACCESS_CLIENT_ID')}`);
    args.push('--header', `CF-Access-Client-Secret:${envRef('CF_ACCESS_CLIENT_SECRET')}`);
    env.CF_ACCESS_CLIENT_ID = CF_ID;
    env.CF_ACCESS_CLIENT_SECRET = CF_SECRET;
  }
  const value = { mcpServers: { kronaut: { command: 'npx', args, env } } };
  return JSON.stringify(value, null, 2);
}

function staticHeaders(cloudflare: boolean): Record<string, string> {
  const headers: Record<string, string> = { Authorization: `Bearer ${KEY}` };
  if (cloudflare) {
    headers['CF-Access-Client-Id'] = CF_ID;
    headers['CF-Access-Client-Secret'] = CF_SECRET;
  }
  return headers;
}

function cursor({ address, cloudflare }: AgentConfigInput): string {
  const headers = staticHeaders(cloudflare);
  return JSON.stringify({ mcpServers: { kronaut: { url: address, headers } } }, null, 2);
}

function codex({ address, cloudflare }: AgentConfigInput): string {
  const lines = [
    '[mcp_servers.kronaut]',
    `url = "${address}"`,
    'bearer_token_env_var = "KRONAUT_API_KEY"',
  ];
  if (cloudflare) {
    lines.push(
      'env_http_headers = { "CF-Access-Client-Id" = "CF_ACCESS_CLIENT_ID", "CF-Access-Client-Secret" = "CF_ACCESS_CLIENT_SECRET" }',
    );
  }
  return lines.join('\n');
}

function hermes({ address, cloudflare }: AgentConfigInput): string {
  const lines = [
    'mcp_servers:',
    '  kronaut:',
    `    url: "${address}"`,
    '    headers:',
    `      Authorization: "Bearer ${envRef('KRONAUT_API_KEY')}"`,
  ];
  if (cloudflare) {
    lines.push(`      CF-Access-Client-Id: "${envRef('CF_ACCESS_CLIENT_ID')}"`);
    lines.push(`      CF-Access-Client-Secret: "${envRef('CF_ACCESS_CLIENT_SECRET')}"`);
  }
  return lines.join('\n');
}

function grok({ address, cloudflare }: AgentConfigInput): string {
  const headers = staticHeaders(cloudflare);
  const tool = { type: 'mcp', server_url: address, server_label: 'kronaut', headers };
  return JSON.stringify(tool, null, 2);
}

const BUILDERS: Record<KeyClient, (input: AgentConfigInput) => string> = {
  claude_code: claudeCode,
  claude_desktop: claudeDesktop,
  cursor,
  codex,
  hermes,
  grok,
};

export function agentConfig(client: KeyClient, input: AgentConfigInput): string {
  return BUILDERS[client](input);
}
