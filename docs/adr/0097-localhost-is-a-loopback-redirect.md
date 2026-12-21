# ADR-0097: `localhost` is a loopback redirect for MCP clients

- **Status:** Proposed
- **Date:** 2026-12-21
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** ADR-0088 (redirect URIs)
- **Enforced by:** `apps/server/src/identity/auth/oauth/redirect.test.ts`

## Decision

An OAuth redirect URI with scheme `http` and host `localhost` counts as a loopback redirect, next to `127.0.0.1` and `[::1]`. It gets the same rules: the port is ignored, while path and query match exactly, and the consent page shows the loopback warning. Any other `http` host stays refused, and `https` URIs still match exactly.

## Why

Claude Code's Client ID Metadata Document lists `http://localhost/callback` and `http://127.0.0.1/callback`, and Claude Code redirects to `localhost` (claude.com/docs/connectors/building/authentication, checked 2026-12-21). Kronaut refuses the whole document today. Cursor's desktop app redirects to `http://localhost:8787/callback` (cursor.com/docs/mcp, checked 2026-12-21). The MCP authorization spec (2025-11-25) allows `localhost` redirects. A process on the same machine can already bind a loopback port, so the name adds no new attacker, and the consent page warns about loopback redirects either way.

## Rejected

- Keep refusing `localhost`. Claude Code and Cursor desktop then can't sign in and need a pasted API key.
- Accept the document but drop its `localhost` entries. Claude Code still sends a `localhost` redirect, which then fails to match.

## Revisit when

A client is found that resolves `localhost` off the device, or the MCP spec drops `localhost` redirects.
