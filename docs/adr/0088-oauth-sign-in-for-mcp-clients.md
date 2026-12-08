# ADR-0088: OAuth sign-in for MCP clients

- **Status:** Proposed
- **Date:** 2026-12-08
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Spec:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Roadmap](../architecture/09-roadmap.md), [Operations](../architecture/11-operations.md)
- **Supersedes in part:** [ADR-0072](0072-mcp-transport-and-auth.md) (authentication: API keys only, no `resource_metadata`, `/.well-known/oauth-protected-resource` answers 404)
- **Extends:** [ADR-0013](0013-access-grants-and-grant-tokens.md) (grant kind `oauth`, token kinds `access` and `refresh`), [ADR-0070](0070-api-key-management-and-rate-limits.md) (grants, rate limits)

## Context

ADR-0072 lets an MCP client in only with a pasted `Authorization: Bearer kro_…` and leaves OAuth with dynamic client registration for Phase 3. Chat apps that run agents in their own cloud can't do that:

- **ChatGPT:** custom MCP connectors offer only OAuth or no authentication, with no static header (OpenAI, developers.openai.com/api/docs/guides/developer-mode, checked 2026-12-08). A server that needs a login must be an OAuth-protected resource.
- **Meta Muse:** unclear. No official Meta page describes MCP connectors in the Muse app; third-party guides say it adds remote servers by URL and signs in with OAuth. If it connects at all, it will be the same way.
- **Clients that take headers** (Claude Code, Claude Desktop, Cursor, Codex, the xAI API) keep working with API keys.

Outcome 1 in [Goal](../GOAL.md) is that an agent does the whole job. The most-used chat agents can't reach Kronaut today, so this can't wait for SaaS.

The v1 schema already allows it: `access_grants.kind` includes `oauth` with a required `oauth_client_id`, and `grant_tokens.kind` includes `access` and `refresh` with a `family_id`. The `oauth_clients` table was left out as a later additive table (`v1.sql` header).

## Decision

**Kronaut is its own OAuth 2.1 authorization server for its MCP route.** An OAuth sign-in creates an `oauth` grant. From then on it is a grant like an API key: same `authorize()`, same scopes ∩ sponsor's current role ∩ `access_scopes`, same rate-limit bucket, same never-grantable list. It is not a second authorization path (ADR-0013).

**Flow:** authorization code with PKCE (`S256` only). Public clients only: no client secret, no implicit, password or client-credentials grant.

**Discovery** (MCP authorization spec, RFC 9728, RFC 8414):
- A 401 from `mcp.endpoint` carries `WWW-Authenticate: Bearer realm="kronaut", resource_metadata="<origin>/.well-known/oauth-protected-resource/v1/workspaces/<id>/mcp"`.
- That per-path document names the resource (the workspace's MCP URL), the authorization server (the instance origin) and the supported scopes. The bare `/.well-known/oauth-protected-resource` stays 404, because a resource is one workspace.
- `/.well-known/oauth-authorization-server` describes the endpoints below, `code_challenge_methods_supported: ["S256"]`, `token_endpoint_auth_methods_supported: ["none"]` and `client_id_metadata_document_supported: true`.

**Client registration, both ways the MCP spec allows:**
- **Client ID Metadata Documents:** the `client_id` is an HTTPS URL. Kronaut fetches the document through `packages/egress` (the SSRF policy of ADR-0078), with a size and time limit, and caches it by the URL's cache headers, at most 24 h. The document's `client_id` must equal the URL.
- **Dynamic client registration** (RFC 7591), for clients that only do DCR: `POST /v1/agent-auth/register`, public route, per-IP `oauth` bucket. It stores the client name, redirect URIs and logo URL, and returns a `client_id` with no secret. Registering grants nothing; only a person's consent does. A registered client that has never been consented to is deleted after 30 days.
- **Redirect URIs:** exact string match. `https` only, except `http://127.0.0.1` and `http://[::1]` with any port for native clients (RFC 8252).

**Consent:**
- `GET /agent-auth/authorize` is a web page. It needs a signed-in session and sends a signed-out person through login first.
- The `resource` parameter (RFC 8707) is required and must be one workspace's MCP URL on this host. A missing or foreign resource is an error page, never a redirect.
- The person must hold `grants:manage` in that workspace, the same right as creating an API key (ADR-0070). They become the grant's sponsor.
- The page shows the client's name, the redirect host (marked "not verified" for a DCR client), the workspace, and the scopes asked for ∩ the grantable scopes. The person can drop scopes and restrict the grant to brands, locations and channels, as when creating a key. A never-grantable scope is never offered.
- Allow creates the `oauth` grant and a one-time code. Deny redirects with `access_denied`.

**Tokens:**
- `POST /v1/agent-auth/token`, public route, per-IP `oauth` bucket. It handles `authorization_code` and `refresh_token`.
- **Authorization code:** 256 random bits, single use, 60-second life, bound to the client, redirect URI, PKCE challenge and resource. A second use revokes the grant.
- **Access token:** opaque, the `kro_<key_id>_<secret>` format, `grant_tokens.kind = 'access'`, a 1-hour life. It is valid only on the workspace in its resource; the existing `bind()` already refuses another workspace.
- **Refresh token:** same format, `kind = 'refresh'`, rotated on every use within one `family_id`. Reuse of a spent refresh token revokes the whole family and the grant (OAuth 2.1 refresh-token rotation). A family dies 30 days after its last use.
- Tokens are stored only as HMAC hashes under `grant-token/v1`, as API keys are. No JWTs: every request reads the grant anyway for the sponsor's current role, so a signed token would only add a second revocation problem.
- `POST /v1/agent-auth/revoke` (RFC 7009) revokes a token, or its family for a refresh token.

**Management:** OAuth grants appear on Settings → API keys under **Connected agents**, with the client's name, sponsor, scopes and last use. Revoking one uses the existing grant revoke (ADR-0070) and kills all its tokens. Audit: `grant.created` with `kind = 'oauth'` and the client id, and `grant.revoked`. Never a token, code or verifier.

**Host, Origin and Access:**
- The token, register and revoke endpoints and both `/.well-known` documents are bound with `sameHost`, like `mcp.endpoint`.
- They answer without `Origin` checks, because chat apps call them server-to-server.
- Behind Cloudflare Access, these paths and `/v1/workspaces/*/mcp` need a bypass policy. A chat app's cloud can't send a service token, so the OAuth token alone protects them.

**Schema:** one additive migration.
- An `oauth_clients` table: id, the `client_id` (URL or generated), `registration` (`metadata_document | dynamic`), name, redirect URIs, logo URL, `created_at` and `last_consented_at`.
- An `oauth_codes` table holding hashed codes with their bindings.
- A foreign key from `access_grants.oauth_client_id` to `oauth_clients`, added `NOT VALID`, then `VALIDATE`.
- The tables are instance-wide, not per workspace: one ChatGPT client serves every workspace on the instance. They are read and written only through `SECURITY DEFINER` functions, like the other cross-tenant data.

## Options considered

- **Chosen:** the decision above.
- Rejected: keeping OAuth in Phase 3. ChatGPT, and likely Muse, then can't connect at all, which works against Outcome 1 now.
- Rejected: an external identity provider (Auth0, Keycloak, Cloudflare Access as the authorization server). It adds a second stateful service to a stack that has only Postgres, and the consent must know Kronaut's scopes and resources anyway.
- Rejected: only DCR. The 2025-11-25 MCP spec prefers Client ID Metadata Documents, and clients are moving to them.
- Rejected: only Client ID Metadata Documents. Clients that only do DCR could not connect.
- Rejected: JWT access tokens. See Tokens above.
- Rejected: letting any member consent with their own role. That would let an editor create a credential, which only owners and admins can do today (ADR-0070). It can be widened later by its own ADR.
- Rejected: one OAuth grant for many workspaces. Every grant route is workspace-bound, and a resource per workspace keeps `bind()` unchanged.

## Consequences

- ChatGPT, and any MCP client that follows the MCP authorization spec, can connect without a pasted key. Whether Muse can is checked when it is built.
- The instance must be reachable from the internet over HTTPS for these clients. A server reachable only on a LAN or through Cloudflare Access without a bypass can't be used from a chat app's cloud.
- New public routes enter the public-route snapshot (ADR-0081). [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Operations](../architecture/11-operations.md) and the [Self-hosting guide](../guides/self-hosting.md) change in the build PRs. The [Roadmap](../architecture/09-roadmap.md) moves "MCP OAuth/DCR" from Phase 3 to Phase 2.
- A DCR endpoint is open to anyone. The per-IP bucket, the 30-day purge of unconsented clients and the "not verified" label limit the abuse. Consent stays the only way to a grant.
- Revisit when: the MCP authorization spec changes its required registration method, a client needs a confidential-client flow, or members other than owners and admins need to connect their own agents.
