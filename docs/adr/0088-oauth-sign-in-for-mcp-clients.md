# ADR-0088: OAuth sign-in for MCP clients

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Spec:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Roadmap](../architecture/09-roadmap.md), [Operations](../architecture/11-operations.md)
- **Supersedes in part:** [ADR-0072](0072-mcp-transport-and-auth.md) (authentication: API keys only, no `resource_metadata`, `/.well-known/oauth-protected-resource` answers 404, OAuth in Phase 3)
- **Extends:** [ADR-0013](0013-access-grants-and-grant-tokens.md) (grant kind `oauth`, token kinds `access` and `refresh`), [ADR-0070](0070-api-key-management-and-rate-limits.md) (grants, rate limits), [ADR-0078](0078-egress-is-the-only-network-path.md) (an egress policy)

## Context

ADR-0072 lets an MCP client in only with a pasted `Authorization: Bearer kro_…` and leaves OAuth for Phase 3. Chat apps that run agents in their own cloud can't do that:

- **ChatGPT:** custom MCP connectors offer "OAuth, No authentication, and OAuth or no authentication", with no static header (OpenAI, developers.openai.com/api/docs/guides/developer-mode, checked 2026-12-08). A server that needs a login must be an OAuth-protected resource.
- **Meta Muse:** no official Meta page describes MCP connectors in the Muse app (searched 2026-12-08). Third-party guides say it adds remote servers by URL with an OAuth sign-in. This is unverified; Muse is checked when this is built.
- **Clients that take headers** (Claude Code, Claude Desktop, Cursor, Codex, the xAI API) keep working with API keys.

Outcome 1 in [Goal](../GOAL.md) is that an agent does the whole job. The most-used chat agents can't reach Kronaut today, so this moves to Phase 2.

The v1 schema already allows it: `access_grants.kind` includes `oauth` with a required `oauth_client_id`, and `grant_tokens.kind` includes `access` and `refresh` with a `family_id`. The `oauth_clients` table was left out as a later additive table (`v1.sql` header).

## Decision

**Kronaut is its own OAuth 2.1 authorization server for its MCP route.**
- An OAuth sign-in creates an `oauth` grant. From then on it is a grant like an API key: the same `authorize()`, the same scopes ∩ sponsor's current role ∩ `access_scopes`, and the same never-grantable list. It is not a second authorization path (ADR-0013).
- **Flow:** authorization code with PKCE (`S256` only).
- **Public clients only, by choice:** no client secret, and no pre-registered clients. Implicit, password and client-credentials grants are not offered.

### Audience

The MCP spec requires a server to accept only tokens issued for it.

- **Access tokens:** an OAuth `access` token is accepted on exactly one resource, the workspace's `mcp.endpoint` named at consent. The tools on that route run their REST routes in-process (`ctx.dispatch`, ADR-0072), and those calls carry the same token.
- **Everywhere else:** a network request to any other route with an `access` token gets 401, as a `refresh` token does today.
- **API keys:** they keep working on both REST and MCP.
- **Consequence:** an OAuth client can't use the REST-only media upload (ADR-0086). It adds media with `add_media_from_url`.

### Discovery

Discovery follows the MCP authorization spec, RFC 9728 and RFC 8414.

- **401 from `mcp.endpoint`:** carries `WWW-Authenticate: Bearer realm="kronaut", resource_metadata="<origin>/.well-known/oauth-protected-resource/v1/workspaces/<id>/mcp"`. It names no `scope`: the MCP spec has a client then ask for `scopes_supported`, and the person picks at consent.
- **Insufficient scope:** there is no step-up. A tool the grant can't use is hidden from `tools/list` (ADR-0072), so no `insufficient_scope` 403 is sent. A person who wants more scopes connects the agent again.
- **Protected-resource document:** the per-path document names the resource (the workspace's MCP URL), the authorization server (the instance origin) and `scopes_supported` (the grantable scopes). The bare `/.well-known/oauth-protected-resource` stays 404, because a resource is one workspace.
- **Authorization-server document:** `/.well-known/oauth-authorization-server` describes the endpoints below. It also declares `code_challenge_methods_supported: ["S256"]`, `token_endpoint_auth_methods_supported: ["none"]` and `client_id_metadata_document_supported: true`.

### Client registration

The MCP spec lists pre-registration, then Client ID Metadata Documents (SHOULD), then dynamic client registration (MAY). Kronaut offers the last two.

**Client ID Metadata Documents:**
- The `client_id` is an HTTPS URL. Kronaut fetches the document through a dedicated egress policy, `CLIENT_METADATA_EGRESS`: any public host, port 443, 5 s, 64 KB, no redirects.
- It caches the document by its cache headers, at most 24 h. The document's `client_id` must equal the URL.

**Dynamic client registration (RFC 7591):**
- Route: `POST /v1/agent-auth/register`, public.
- It stores the client name and redirect URIs, and returns a `client_id` with no secret. A logo is ignored, because the consent page's CSP can't load foreign images.
- Registering grants nothing; only a person's consent does.
- The `instance_retention` purge deletes a client, registered or fetched, that was created more than 24 hours ago, has never been consented to (`last_consented_at` is null), and that no `access_grants` or unexpired `oauth_codes` row references. A client with any grant, live or revoked, is never deleted.

**Redirect URIs:**
- Exact string match.
- `https` only, except `http://127.0.0.1` and `http://[::1]` for native clients (RFC 8252). For a registered loopback URI the port is ignored; scheme, host, path and query still match exactly.

### Consent

**`GET /agent-auth/authorize`:**
- It is a web page. It needs a signed-in session, and sends a signed-out person through login first.
- **Validation:** it first checks `client_id`, `redirect_uri` and `resource`.
  - An unknown client, a redirect URI that doesn't match, or a resource that isn't one workspace's MCP URL on this host gets an error page. It never redirects.
  - Only after these checks pass may an error, or a Deny, redirect to the client with `error`.
- **Who may consent:** the person must hold `grants:manage` in that workspace (owners and admins), the same right as creating an API key (ADR-0070).
  - The person needs workspace-wide access, as for creating a key (ADR-0070). A restricted member can't consent at all.
  - The person becomes the grant's sponsor.
- **What the page shows:**
  - the client's name;
  - the **client_id's host** for a metadata-document client, and "not verified" for a DCR client;
  - the redirect host, with a warning when it is a loopback address;
  - the workspace;
  - every grantable scope the person's role allows. What starts checked is `posts:read` plus the requested scopes that are in the safe set (`posts:draft`, `posts:submit`); with no request, the whole safe set. A client that asks for every scope still gets at most the safe set unless the person checks more, and a client that asks only for `posts:read` gets only that.
- **Choosing:** the person can check or uncheck scopes and restrict the grant to brands, locations and channels, as when creating a key.
  - `posts:read` is always included and can't be dropped, because MCP needs it to connect (ADR-0072).
  - A never-grantable scope is never offered.

**Consent submit:** `POST /v1/workspaces/:workspaceId/agent-auth/consent`.
- `:workspaceId` must be the workspace named in `resource`, else 422.
- Session only, with action `grants:manage`.
- It is a same-origin POST from the consent page that carries the authorize request's parameters (client, redirect URI, PKCE challenge, resource, `state`). The server checks them all again, so a forged submit can't swap the client or redirect.
- It is protected like every session write, by the `SameSite=Lax` session cookie. The page can't be framed (`frame-ancestors 'none'`). The build PR adds a CSRF test and a framing test for this route.
- **Repeat consent:** a new consent by the same person for the same client and workspace creates a new grant and revokes the older one in the same redeem transaction (an unredeemed code leaves the older grant alive), so Connected agents shows one live connection per client and sponsor.
- **Allow:** stores a one-time code with the consent: workspace, sponsor, client, redirect URI, PKCE challenge, resource, scopes and access rows. No grant is created yet.

### Tokens

**Token endpoint:** `POST /v1/agent-auth/token`, public. It handles `authorization_code` and `refresh_token`.

**Authorization code:**
- 256 random bits, stored as a hash, single use, with a 60-second life.
- Redeeming it checks the client, redirect URI, PKCE verifier and resource.
- **A valid redeem** creates the `oauth` grant, its first tokens and `grant.created`, in one transaction. A code nobody redeems leaves no grant, and is deleted by the retention purge.
- **A second redeem** revokes the grant.

**Granted scope:** the token response always carries `scope`, the scopes the person granted, which may differ from the request.

**Access token:**
- Opaque, in the `kro_<key_id>_<secret>` format, `grant_tokens.kind = 'access'`, with a 1-hour life.
- Its audience is the one resource above.

**Refresh token:**
- Same format, `kind = 'refresh'`, rotated on every use within one `family_id`. Rotation is required for public clients.
- **Reuse:** a spent refresh token revokes the grant, the OAuth 2.1 reuse rule. There is no grace window: a grace would let a thief who refreshes first keep the family while the real client's retry changes nothing. A client that refreshes twice in parallel loses its connection, and the person connects again.
- **One family per grant:** an `oauth` grant has exactly one refresh family. Access tokens belong to the grant, so revoking the grant revokes them all.
- **Lifetime:** a family dies 30 days after its last use, and 365 days after the consent at most. A daily per-workspace task run through `sweep_workspaces` then revokes the grant with the existing grant revoke (`grant.revoked`), so Connected agents never lists a dead connection.
- **Resource:** a refresh that names a `resource` must name the grant's own; the new tokens keep it.

**Grant:** no `expires_at` and no `rate_limit_per_min` are set at consent, so the 300-a-minute default applies (ADR-0070).

**Storage:** tokens are stored only as HMAC hashes under `grant-token/v1`, as API keys are.
- No JWTs: every request reads the grant anyway for the sponsor's current role.
- A signed token would only add a second revocation problem.

**Revoke endpoint:** `POST /v1/agent-auth/revoke` (RFC 7009). Revoking a refresh token revokes the grant and all its tokens; revoking an access token revokes that token only.

### Rate limits

- The limiter keeps ADR-0070's order: it runs before the body is parsed, so these public routes are limited per client address. Where ADR-0070 has no client address (behind any proxy while `ACCESS_AUD` is unset), they are unlimited, as every public route is there today, except register (below).
- **Register:** a new per-IP family `agent_register`, at 10 a minute. Where the server knows no client address, register falls back to one instance-wide `agent_register` bucket at 10 a minute, because it is the only public route that stores a row per anonymous request. On top, at most 10,000 never-consented clients exist at once; past that, register answers 503 until the purge frees room.
- **Token and revoke:** a new per-IP family `agent_token`, at 600 a minute. A chat app calls from a few addresses for all its users, so it needs more than the 30 of the other families. Anyone flooding it spends only their own address's bucket.
- Per-family sizes are new: today one size serves every family, so the build adds a size per family. The keys fit the existing `endpoint:` prefix of the `rate_buckets` CHECK.
- The `oauth` family stays for channel connects and provider documents.

### Standing approvals and onboarding

- **Standing approvals:** an OAuth grant can't hold one; they stay `api_key` only (ADR-0084). Posts an OAuth agent submits wait for a person's approval. Extending standing approvals to OAuth grants needs its own ADR, which ADR-0084 names as its revisit trigger.
- **First-run checklist:** every agent step counts OAuth grants as it counts API keys: "Create an API key" is done with a live OAuth grant, and the draft, approval and published steps count posts an OAuth grant created. The `onboarding.get` route description changes with it.

### Management

- OAuth grants appear on Settings → API keys under **Connected agents**, with the client's name, sponsor, scopes and last use.
- Revoking one uses the existing grant revoke (ADR-0070) and kills all its tokens.
- **Audit:** `grant.created` with `kind = 'oauth'` and the client id, and `grant.revoked`. Never a token, code or verifier.

### Host, Origin and Access

- **`sameHost`:** the token, register and revoke endpoints and both `/.well-known` documents are bound with it, like `mcp.endpoint`.
  - Chat apps call them server-to-server without an `Origin`, which passes.
  - A request that carries a foreign `Origin` gets 403 as today, so clients running in a browser are not supported.
- **Cloudflare Access:** a chat app's cloud can't send a service token. A new opt-in setting, `ACCESS_EXEMPT_AGENT_AUTH` (off by default), lets the server's own Access check skip these paths. `accessExempt` then also reads the request's headers. The exempt paths are:
  - the agent-auth token, register and revoke routes;
  - both `/.well-known` documents;
  - `POST /v1/workspaces/*/mcp` from a request that carries no Access assertion.

  With the setting on, the OAuth token or API key alone protects these paths, and the operator adds a matching Bypass application. With it off, an instance behind Access keeps today's behaviour and chat apps can't connect. The consent page and its submit always stay behind Access, because the person signs in there.

### Schema

One additive migration:
- **`oauth_clients`:** `id` (uuid), `client_id` (the URL or a generated id, unique), `registration` (`metadata_document | dynamic`, text + CHECK), name, redirect URIs, `fetched_at` and `refetch_after` (when a metadata document was read, and when its cache time from the response headers, at most 24 h, runs out), `created_at` and `last_consented_at` (set when a person allows, before any grant exists).
- **`oauth_codes`:** the hashed code with its consent payload, as described under Tokens.
- **Foreign key:** from `access_grants.oauth_client_id` to `oauth_clients.id`, `ON DELETE RESTRICT`, added `NOT VALID`, then `VALIDATE`.
- **Instance-wide tables:** one ChatGPT client serves every workspace. They get the default-deny grants of every global table. They are read and written only through `SECURITY DEFINER` functions on the definer allowlist (ADR-0056). Their purge joins `purge_instance_retention`.

## Options considered

- **Chosen:** the decision above.
- Rejected: keeping OAuth in Phase 3. ChatGPT, and likely Muse, can't connect until then.
- Rejected: an external identity provider (Auth0, Keycloak, Cloudflare Access as the authorization server). It adds a second stateful service to a stack that has only Postgres. The consent must know Kronaut's scopes and resources anyway.
- Rejected: only DCR. The 2025-11-25 MCP spec prefers Client ID Metadata Documents, and clients are moving to them.
- Rejected: only Client ID Metadata Documents. Clients that do only DCR could not connect.
- Rejected: pre-registered clients with secrets. Each instance would need a manual setup per chat app.
- Rejected: OAuth access tokens on the whole REST API. It breaks the MCP spec's audience rule; agents that need REST use an API key.
- Rejected: JWT access tokens. See Tokens.
- Rejected: a refresh-reuse grace window. See Refresh token.
- Rejected: a rate-limit bucket per client. A public `client_id` is no secret, so anyone could empty ChatGPT's bucket for every user, and the client id is in the body, which the limiter doesn't parse.
- Rejected: letting any member consent with their own role. Only owners and admins create credentials today (ADR-0070); the maintainer kept that on 2026-12-08.
- Rejected: one OAuth grant for many workspaces. Every grant route is workspace-bound, and one resource per workspace keeps `bind()` unchanged.
- Rejected: creating the grant at consent. A code that is never redeemed would leave a grant without tokens in the list and the audit log.

## Consequences

- ChatGPT, and any MCP client that follows the MCP authorization spec, can connect without a pasted key. Whether Muse can is checked when this is built.
- **Reachability:** the instance must be reachable from the internet over HTTPS for these clients. A server only on a LAN can't be used from a chat app's cloud.
- **Docs that change in the build PRs:**
  - New public routes enter the public-route snapshot (ADR-0081).
  - [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Operations](../architecture/11-operations.md), the [Self-hosting guide](../guides/self-hosting.md) (the Access bypass paths) and the [Connect an agent guide](../guides/connect-an-agent.md) change as each part lands.
  - The [Roadmap](../architecture/09-roadmap.md) moves "MCP OAuth/DCR" to Phase 2 now.
- **The open DCR endpoint:** anyone can call it. The per-IP bucket, or the instance-wide fallback bucket where the server knows no client address, the 10,000 cap, the 24-hour purge of clients nobody consented to and the "not verified" label limit the abuse. Consent stays the only way to a grant.
- **DCR can be flooded:** an attacker with many addresses can fill the cap, or one caller can drain the fallback bucket, and block new DCR-only clients for up to a day. Already-connected agents and metadata-document clients are not affected. We accept this; a real sign-in consents within minutes, so the 24-hour purge frees room quickly.
- **Re-consent:** a chat app's connection needs a fresh consent at least once a year, and after any refresh-token reuse.
- **Behind Cloudflare Access:** chat apps work only after the operator turns on `ACCESS_EXEMPT_AGENT_AUTH` and adds the Bypass application.
- **Revisit when:**
  - the MCP authorization spec changes its required registration method;
  - a client needs a confidential-client flow or REST access over OAuth;
  - members other than owners and admins need to connect their own agents.
