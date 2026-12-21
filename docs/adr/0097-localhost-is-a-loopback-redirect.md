# ADR-0097: `localhost` is a loopback redirect for MCP clients

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** ADR-0088 (redirect URIs)
- **Enforced by:** `apps/server/src/identity/auth/oauth/redirect.test.ts`

## Decision

An OAuth redirect URI with scheme `http` and host `localhost` counts as a loopback redirect, next to `127.0.0.1` and `[::1]`. It gets the same rules: the port is ignored, while path and query match exactly, and the consent page shows the loopback warning. Any other `http` host stays refused, and `https` URIs still match exactly.

## Why

Claude Code's Client ID Metadata Document lists `http://localhost/callback` and `http://127.0.0.1/callback`, and Claude Code redirects to `localhost` (claude.com/docs/connectors/building/authentication, checked 2026-12-21). Kronaut refuses the whole document today. Cursor's desktop app redirects to `http://localhost:8787/callback` (cursor.com/docs/mcp, checked 2026-12-21). The MCP authorization spec (2025-11-25) allows `localhost` redirects.

This goes against RFC 8252, which ADR-0088 follows for loopback redirects. RFC 8252 §8.3 calls `localhost` NOT RECOMMENDED, because the name can resolve off the device (a hosts file, a resolver, proxy settings) and can be blocked by a firewall. The risk is accepted for three reasons:
- The browser resolves the redirect, and Chrome and Firefox resolve `localhost` to loopback without asking DNS, as the Secure Contexts spec and the "Let localhost be localhost" draft ask. For a browser that doesn't (Safari's behaviour wasn't checked), the protection rests on the next reason alone.
- Where a machine still sends the redirect elsewhere, the code that leaks is useless alone: PKCE `S256` is required, so redeeming it needs the client's verifier, and the code is single use and lives 60 seconds (ADR-0088).
- The consent page already warns about loopback redirects, and a process on the same machine can already bind a loopback port.

## Rejected

- Keep refusing `localhost`. Claude Code and Cursor desktop then can't sign in and need a pasted API key.
- Accept the document but drop its `localhost` entries. Claude Code still sends a `localhost` redirect, which then fails to match.

## Revisit when

PKCE stops being required for every client, Chrome or Firefox resolves `localhost` through DNS or proxy settings again, or the MCP spec drops `localhost` redirects.
