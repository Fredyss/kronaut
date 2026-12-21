import { describe, expect, it } from 'vitest';
import { AGENT_CLIENTS, agentConfig, isSignInClient, KEY_CLIENTS } from './agent-config.ts';

const address = 'https://k.example/v1/workspaces/ws_1/mcp';
const off = { address, cloudflare: false };
const on = { address, cloudflare: true };

describe('agentConfig', () => {
  it('builds the Claude Code command', () => {
    expect(agentConfig('claude_code', off)).toBe(
      [
        'claude mcp add --transport http kronaut https://k.example/v1/workspaces/ws_1/mcp \\',
        '  --header "Authorization: Bearer <your API key>"',
      ].join('\n'),
    );
    expect(agentConfig('claude_code', on)).toBe(
      [
        'claude mcp add --transport http kronaut https://k.example/v1/workspaces/ws_1/mcp \\',
        '  --header "Authorization: Bearer <your API key>" \\',
        '  --header "CF-Access-Client-Id: <service token id>" \\',
        '  --header "CF-Access-Client-Secret: <service token secret>"',
      ].join('\n'),
    );
  });

  it('builds the Hermes Agent YAML with the key from the environment', () => {
    const base = [
      'mcp_servers:',
      '  kronaut:',
      '    url: "https://k.example/v1/workspaces/ws_1/mcp"',
      '    headers:',
      '      Authorization: "Bearer $' + '{KRONAUT_API_KEY}"',
    ];
    expect(agentConfig('hermes', off)).toBe(base.join('\n'));
    expect(agentConfig('hermes', on)).toBe(
      [
        ...base,
        '      CF-Access-Client-Id: "$' + '{CF_ACCESS_CLIENT_ID}"',
        '      CF-Access-Client-Secret: "$' + '{CF_ACCESS_CLIENT_SECRET}"',
      ].join('\n'),
    );
  });

  it('builds the common MCP JSON for Cursor and other clients', () => {
    expect(agentConfig('cursor', off)).toBe(`{
  "mcpServers": {
    "kronaut": {
      "url": "https://k.example/v1/workspaces/ws_1/mcp",
      "headers": {
        "Authorization": "Bearer <your API key>"
      }
    }
  }
}`);
    expect(agentConfig('cursor', on)).toBe(`{
  "mcpServers": {
    "kronaut": {
      "url": "https://k.example/v1/workspaces/ws_1/mcp",
      "headers": {
        "Authorization": "Bearer <your API key>",
        "CF-Access-Client-Id": "<service token id>",
        "CF-Access-Client-Secret": "<service token secret>"
      }
    }
  }
}`);
  });

  it('builds the Codex TOML', () => {
    expect(agentConfig('codex', off)).toBe(
      [
        '[mcp_servers.kronaut]',
        'url = "https://k.example/v1/workspaces/ws_1/mcp"',
        'bearer_token_env_var = "KRONAUT_API_KEY"',
      ].join('\n'),
    );
    expect(agentConfig('codex', on)).toBe(
      [
        '[mcp_servers.kronaut]',
        'url = "https://k.example/v1/workspaces/ws_1/mcp"',
        'bearer_token_env_var = "KRONAUT_API_KEY"',
        'env_http_headers = { "CF-Access-Client-Id" = "CF_ACCESS_CLIENT_ID", "CF-Access-Client-Secret" = "CF_ACCESS_CLIENT_SECRET" }',
      ].join('\n'),
    );
  });

  it('builds the xAI remote MCP tool for Grok', () => {
    expect(agentConfig('grok', off)).toBe(`{
  "type": "mcp",
  "server_url": "https://k.example/v1/workspaces/ws_1/mcp",
  "server_label": "kronaut",
  "headers": {
    "Authorization": "Bearer <your API key>"
  }
}`);
    expect(agentConfig('grok', on)).toBe(`{
  "type": "mcp",
  "server_url": "https://k.example/v1/workspaces/ws_1/mcp",
  "server_label": "kronaut",
  "headers": {
    "Authorization": "Bearer <your API key>",
    "CF-Access-Client-Id": "<service token id>",
    "CF-Access-Client-Secret": "<service token secret>"
  }
}`);
  });

  it('never ends with a newline', () => {
    for (const client of KEY_CLIENTS) {
      expect(agentConfig(client, on).endsWith('\n')).toBe(false);
    }
  });
});

describe('isSignInClient', () => {
  it('marks the chat apps that sign in, and only them', () => {
    expect(AGENT_CLIENTS.filter(isSignInClient)).toEqual([
      'claude_app',
      'chatgpt',
      'gemini',
      'grok_app',
    ]);
    expect(AGENT_CLIENTS.filter((client) => !isSignInClient(client))).toEqual([...KEY_CLIENTS]);
  });
});
