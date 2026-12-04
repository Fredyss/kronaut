---
id: TASK-022
prd: PRD-007
title: Show ready agent configurations on the API keys page
kind: logic
depends_on: []
touches:
  - apps/web/src/lists/api-keys/mcp-address.tsx
  - apps/web/src/lists/api-keys/agent-config.ts
  - apps/web/src/lists/api-keys/agent-config.test.ts
  - apps/web/src/lists/api-keys/connect-agent.test.tsx
  - packages/i18n/messages/integrations/en.json
  - packages/i18n/messages/integrations/sk.json
  - packages/i18n/messages/integrations/cs.json
  - packages/i18n/src/paraglide-integrations/**
  - apps/web/src/lists/api-keys/client-picker.tsx
interface:
  - module: apps/web/src/lists/api-keys/agent-config.ts
    change: add
    signature: "export const AGENT_CLIENTS = ['claude_code', 'claude_desktop', 'cursor', 'codex'] as const; export type AgentClient = (typeof AGENT_CLIENTS)[number]; export interface AgentConfigInput { readonly address: string; readonly cloudflare: boolean } ; export function agentConfig(client: AgentClient, input: AgentConfigInput): string"
  - module: apps/web/src/lists/api-keys/mcp-address.tsx
    change: modify
    signature: "export function McpAddress({ workspaceId }: { readonly workspaceId: string }): ReactNode (same export and props; now renders the Connect an agent section)"
acceptance:
  - 'For address "https://k.example/v1/workspaces/ws_1/mcp", agentConfig returns exactly the PRD-007 text for each of the four clients, with cloudflare false and with cloudflare true: claude_code as the shell command, claude_desktop and cursor as JSON.stringify(value, null, 2) of the PRD objects (keys in the PRD order), codex as the TOML lines; no output contains a newline at the end.'
  - 'On Settings → API keys, an owner sees a card titled "Connect an agent" with the MCP address <origin>/v1/workspaces/<id>/mcp, a "Copy address" button, four toggle buttons in the group "Agent client" (Claude Code, Claude Desktop, Cursor and other clients, Codex) of which only Claude Code has aria-pressed true, and a code block holding agentConfig(''claude_code'', { address, cloudflare: false }) with the Claude Code hint.'
  - 'Pressing "Codex" sets aria-pressed true on Codex only and shows the Codex configuration and hint; checking "My server is behind Cloudflare Access" then shows agentConfig(''codex'', { address, cloudflare: true }) and keeps Codex selected.'
  - '"Copy configuration" writes exactly the shown configuration to navigator.clipboard and shows the toast "Copied."; "Copy address" writes the address with the same toast; a rejected clipboard write shows the destructive toast "Couldn''t copy. Select the text and copy it yourself."'
  - 'The section also shows the placeholder note and the upload note in the PRD-007 English copy; every new key exists in the integrations catalog in en, sk and cs, and `pnpm check` passes.'
if_unsure:
  - "Literal text from PRD-007 Behaviour (commands, JSON, TOML, file names, header names, placeholders <your API key>, <service token id>, <service token secret>) is code, not a message: keep it in agent-config.ts, untranslated."
  - "Claude Code with Cloudflare: the three --header lines joined with \" \\\\\\n  \" (space, backslash, newline, two spaces), as the PRD shows."
  - "Message keys: integrations_api_keys_mcp_title becomes \"Connect an agent\" (sk, cs translated fresh); add integrations_agent_clients (\"Agent client\"), integrations_agent_claude_code, integrations_agent_claude_desktop, integrations_agent_cursor, integrations_agent_codex (the client names), integrations_agent_cloudflare, integrations_agent_copy_address, integrations_agent_copy_config, integrations_agent_hint_claude_code, integrations_agent_hint_claude_desktop, integrations_agent_hint_cursor, integrations_agent_hint_codex, integrations_agent_placeholder, integrations_agent_upload. Client names stay the product names in sk and cs."
  - "Reuse integrations_api_keys_mcp_hint for the address hint. The toasts get their own keys, integrations_agent_copied (\"Copied.\") and integrations_agent_copy_failed (\"Couldn't copy. Select the text and copy it yourself.\"), since the existing ones speak of the key."
  - "Order inside the card: address hint, address, Copy address, the client group, the Cloudflare checkbox, the client hint, the code block, Copy configuration, the placeholder note, the upload note."
  - "Client buttons: variant default when pressed, outline when not, as views/approvals/open-actions.tsx does; both copy actions are outline Buttons. The Cloudflare checkbox keeps its state when the client changes."
  - "In sk and cs, keep \"Cursor\" and translate \"and other clients\"; keep <your API key> literally in the placeholder note, since it names text in the configuration."
  - "agentConfig inserts the address as given, without validation."
  - Write the clipboard call in mcp-address.tsx with toast from @kronaut/ui; don't import lists/system's CopyButton (same tier).
  - The client buttons are Button from @kronaut/ui with type="button" and aria-pressed, inside a div role="group" with aria-label "Agent client"; the checkbox is a native input type="checkbox" with a label.
  - The code block is <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-sm"><code>…</code></pre>.
  - Put the client group and the Cloudflare checkbox in client-picker.tsx if mcp-address.tsx would pass 200 lines; otherwise don't create it.
  - "connect-agent.test.tsx renders <McpAddress workspaceId=\"ws_1\" /> together with <Toaster dismissLabel=\"Dismiss\" /> (no app, no QueryClient), as settings-page.test.tsx renders its toaster, and stubs navigator.clipboard.writeText; afterEach clicks every Dismiss button, cleans up and restores the clipboard, as lists/system/provider-apps/guide.test.tsx does, and each copy action has its own test; settings-page.test.tsx stays unchanged."
  - If a size budget in apps/web/.size-limit.js fails, stop and report it; the budget file is protected.
out_of_scope:
  - Putting a real API key into a configuration.
  - Changing settings-page.tsx, key-row.tsx, create-dialog.tsx or the token dialog.
  - Any server call from the section, a connection test, or checking that the address is public.
  - Any other client than the four.
dependencies_allowed: false
---

# TASK-022: Show ready agent configurations on the API keys page

## Context

Part of [PRD-007](../PRD-007-agent-onboarding.md), Behaviour "Connect an agent" and UI. It turns the **MCP address** card on Settings → API keys into a **Connect an agent** section with a ready configuration per client.

## Behaviour

- The address as today, with Copy address.
- Four clients, Claude Code first; the chosen one's configuration and hint, with Copy configuration.
- The Cloudflare checkbox adds the two service-token headers to every configuration.
- The placeholder note and the upload note.

## Notes

- The exact configuration text and its sources are in PRD-007 (checked against the clients' official docs on 2026-12-03). Keep it byte for byte.
- `settings-page.tsx` renders `<McpAddress workspaceId=… />` after the key list; keep that call working unchanged, since PRD-005's TASK-015 also changes that page.
