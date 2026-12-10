# Security by construction

| Threat | Kronaut control | Enforced by |
|---|---|---|
| Upload path traversal | no request-derived paths; storage key = `sha256(workspace_id ‖ master_sha256)`; key regex; media served by a separate role without DB creds | fuzz test (encoded `..`, `%2f`, Unicode, symlink) |
| Predictable secrets from a non-crypto PRNG | a single `randomToken()` (`crypto.randomBytes(32)`) | GritQL ban on `Math.random` in server code |
| Routes public by accident (allowlist-based auth) | `defineRoute({auth: 'session'\|'grant'\|'reviewer'\|'public', action, …})` required; deny by default; every route calls `authorize()` | route-enumeration test: every route 401s unless it is in the committed public-route snapshot (CODEOWNERS) |
| Long-lived session tokens; one secret reused for signing and encryption | opaque DB sessions, `__Host-` cookie, HttpOnly, Secure, SameSite=Lax, 7 d idle / 30 d absolute; logout-all = delete rows; a password change revokes all | no JWT lib for sessions; expiry tests |
| Token purpose confusion | per-purpose tables + prefixes (`kro_sess_`, `kro_<key_id>_`, `kro_rvw_`, `kro_rst_`), HKDF-derived HMAC keys per purpose, versioned pepper | no generic `verify(blob)` exists |
| Provider tokens leaked from storage or API responses | envelope vault (ADR-0021) in a separate table; only `packages/credentials` imports it; runtime response parse strips unknown keys | **secret-canary test**: seed `CANARY_*` values, grep every response, error, log, export, MCP output |
| MIME spoof / SVG XSS | quarantine → magic-byte sniff → re-encode (sharp) / remux (ffmpeg) → strip EXIF; allowlist JPEG/PNG/WebP/MP4; separate media hostname, `nosniff`, `CSP: default-src 'none'; sandbox` | polyglot/SVG/HTML fixtures |
| Stored XSS in post previews | ProseMirror JSON only; previews render text nodes | Biome `noDangerouslySetInnerHtml` = error; strict CSP + Trusted Types |
| SSRF via user-supplied URLs | `packages/egress` is the only network path; `setGlobalDispatcher` at boot; per-provider host allowlists; user-supplied hosts (Mastodon, WordPress, RSS, webhooks, URL import) pinned + range-checked; an import URL is treated as a secret and cleared when the import ends | `noRestrictedGlobals: fetch` + restricted imports outside egress; DNS-rebinding test |
| Per-instance app registration (Mastodon, ADR-0051) abused to probe hosts or flood a server | only a connect start by a session holding `channels:connect` registers; at most 10 registrations per workspace per hour (`rate_buckets`, 429 beyond); `instance` is normalised (no port, path, userinfo or IP literal) and egress still range-checks and pins it; the client secret is sealed in the envelope vault | `channels/instance-host.test.ts`, `channels/connect-instance.db.test.ts` |
| A channel selection (ADR-0062) read or confirmed by someone else, or used to connect accounts that weren't offered | only providers whose account credentials hold no secret may use it; the entry is sealed in `ephemeral_kv` for 15 min under a random id and bound to the workspace and user who connected; the routes are session-only with `channels:connect`; confirm saves only a subset of the stored candidates, at most 100, in one transaction that deletes the entry | `channels/selection/selection.db.test.ts` |
| A shared instance bot (`discord_bot`, ADR-0061) steered at a server another workspace added it to | the bot install is a full code grant; the server comes only from the token exchange's `guild` (the redirect's `guild_id` is a hint and ignored); Discord adds a bot only where the person has the permissions; the bot token is an app secret sealed in `provider_apps`, never in account credentials, logs or responses | `discord-bot/connect.test.ts`, `cli/provider-apps.db.test.ts` |
| A leaked or replayed API key; one key or client flooding the API | the token is shown once and stored only as an HMAC; create skips the idempotency store; revoke is immediate; per-key and per-address token buckets in `rate_buckets` answer 429 with `Retry-After`; `X-Forwarded-For` is ignored (ADR-0070) | `identity/auth/grants/grants.db.test.ts`, `base/http/rate-limit/rate-limit.db.test.ts`, `rate-limit/client-ip.test.ts` |
| Forged billing webhooks | raw-body signature verify, event-id idempotency, server-side lookup; the billing module is not registered in owner mode | signature/replay/mismatch tests |
| CI pwn-request | `permissions: {}` default, `pull_request` only, actions pinned to SHA, tag-triggered release in a protected env | zizmor in CI, Dependabot digest pinning (7-day cooldown) |
| Container breakout; secrets in env | distroless nonroot, `read_only`, tmpfs `/tmp`, `cap_drop: ALL`, `no-new-privileges`, digests; secrets via compose `secrets:` files (0400) | compose lint script |
| Injection reads or rewrites users, sessions, entitlements or instance state | global tables default-deny for `kronaut_app` (own rows only for identity, own organization only for billing data); cross-tenant work only through allowlisted `SECURITY DEFINER` functions that return ids; instance release, entitlement and signing-key writes only as `kronaut_operator` (ADR-0056) | `packages/db/test/privileges.sql`: TEN-04..07 compare the catalog with the ADR exactly |

## Principals, roles, policy (ADR-0026..ADR-0029)

- **Principals:** `user | grant | reviewer | system | cli`.
  - The worker runs as `system` and only executes an existing authority.
  - The CLI is break-glass and audited.
- **Roles:** owner, admin, editor, contributor, viewer, client.
  - Approving is a separate `memberships.can_approve` flag, not a role.
- **`authorize(principal, action, resource, inputs)`** returns `allow | allow_scoped{scope} | deny{code} | require_approval`.
  - Precedence: deny > require_approval > allow.
  - It is a single pure function used by routes, every MCP tool and the worker claim.
  - Each decision is audited with `policy_version`.
  - `allow_scoped` answers a restricted principal's read (an action in `READ_SCOPES`) on a resource with no `postId` and no units. The route's own entry check owes it to the handler, like a deny it can't settle yet (ADR-0089).
  - In a route, `ctx.authorize` takes a read action only with a resource whose type names a `postId` or a non-empty `units` tuple, so it never answers `allow_scoped`; one forced past the type (a plain `as` cast, an `any` from `JSON.parse` or a library, or the context assigned to a type that declares `authorize` as a method) fails with a 500. Biome refuses an explicit `any` everywhere and a cast to the `never` keyword (not to an alias of it) or a cast of a cast (through `unknown`, `never` or any other type, under brackets, `!`, a comma, a ternary or `??`, `||`, `&&`) outside tests and testing helpers; a cast split by a call, `await` or a variable is not caught, and `tools/lint/suppressions.ts` refuses `biome-ignore`, `@ts-ignore`, `@ts-nocheck` and the fallow, jscpd and coverage ignore comments everywhere and `@ts-expect-error` outside them. The owner context of scheduled work (`OwnerActing`) takes the same types for `authorize` and `decide`, without that runtime check. A workspace-wide read goes through `ctx.readScope(action, workspaceId)`, which, like `ctx.authorize`, settles the owed check when the action is the route's own, and returns a `ReadScope`. The handler uses it in one of three ways: `filter()` returns the scope (or `null` for the whole workspace) to filter what it returns, counts and related rows included; `refuse(error)` throws that error when the read is scoped, for data with nothing to filter on; `entryGate()` passes it on where each later step authorizes its own resource.
  - A `ReadScope` still unused when one of the handler's database transactions ends, or when the handler returns, fails the request with a 500, so the handler's own body is never sent; a transaction still open then rolls back. The check sees only whether the scope was used, not that every query applied it: a `filter()` whose result is dropped passes like an unlisted entry gate. Tests and review hold that. `tools/lint/entry-gates.ts` lists the files that may name `entryGate`, each with its reason; its test fails when the text of any other `.ts` file under `apps/server/src` that is not a test or testing helper contains the word `entryGate` (the file that defines it, `base/http/read-scope.ts`, aside), or a listed file no longer does.

## Machine access (ADR-0013, ADR-0014, ADR-0027)

- `access_grants` + `grant_tokens`, in the format `kro_<key_id>_<secret>`, looked up by HMAC-SHA256.
- **Effective rights** = scopes ∩ the sponsor's *current* role ∩ `access_scopes` when `resource_scope='restricted'` (0 rows = nothing).
- **Grantable scopes (15):**
  - reads: `brands`, `channels`, `groups`, `posts`, `media`, `analytics`, `comments`, `audit`
  - `posts:draft`, `posts:submit`, `posts:schedule`, `posts:cancel`
  - `media:write`, `comments:write`, `ai:generate`
- **Never grantable** (a DB CHECK enforces this): `approvals:decide`, `channels:connect`, `review_links:create`, `grants:manage`, `members:manage`, `policy:write`, `webhooks:manage`, `settings:write`, `billing:manage`.
- **No key or agent can approve.**
- **Management (ADR-0070):** `GET`/`POST /v1/workspaces/:workspaceId/grants` and `POST …/grants/:grantId/revoke`, session only with `grants:manage` (owner, admin) and workspace-wide access; an API key gets 401.
  - Create makes an `api_key` grant: name, scopes, `resourceScope` with an `access` list of brands, locations and channels, an optional future `expiresAt` and `rateLimitPerMinute`. A never-grantable scope is `422 never_grantable`, an unknown one `422 unknown_scope`.
  - The token, `kro_<16 hex>_<32 random bytes base64url>`, appears only in the create response, which skips `idempotency_keys`. Only its HMAC is stored; the listing shows `tokenPrefix` (`kro_<key_id>`).
  - Revoke sets `revoked_at` on the grant and its tokens in one transaction; the next request with the key is 401. Create and revoke write `grant.created` / `grant.revoked`, never the token or the name.
- **Rate limits (ADR-0070):** token buckets in `rate_buckets`. Each API key gets `endpoint:grant:<id>` at its `rate_limit_per_min`, else 300 a minute; each client address gets an `endpoint:ip:<family>:<HMAC>` bucket per route family (`auth`, `oauth`, `meta` and `public` at 30 a minute; ADR-0088's `agent_register` at 10 and `agent_token` at 600, the latter for the agent-auth token and revoke routes and both `/.well-known` documents), except `/healthz` and `/readyz`. Without a client address only `agent_register` is limited, through one instance-wide `endpoint:instance:agent_register` bucket. Sessions aren't limited. Past a limit: `429 rate_limited` with `Retry-After`.
  - The address is `CF-Connecting-IP` when the Access gate is configured (the tunnel is the only ingress), else the socket address if it is public; a non-public socket address means a proxy, and those requests get no per-IP limit (warned at startup). `X-Forwarded-For` is never read. IPv6 counts by /64. The bucket id is an HMAC under the `rate-ip/v1` purpose key, so no address is stored.

## Approval (ADR-0010, ADR-0011, ADR-0016, ADR-0042, ADR-0084, ADR-0090)

- **Per-destination content hash** over the canonical JCS payload (canonicalisation rules: ADR-0010).
  - ADR-0010's `\r\n → \n` and NFC are applied together until the text stops changing, so canonicalisation is idempotent. A run of CRs before an LF collapses to one LF (`x\r\r\n` → `x\n`); any other lone CR stays.
- **Schedule binding:** `approved_scheduled_local/tz/tolerance_min` columns, checked by CHECK.
- **Policy:** `mode none|required`, with an optional override per brand.
  - A post's policy combines one source per brand among its non-canceled destinations' channels, read live: the brand's override, else the workspace row; a channel without a brand, and a post without destinations, use the workspace row (ADR-0059).
  - The strictest value wins in each field: `required` if any source requires it, the highest approval count among those, self-approval only if every source allows it, the lowest tolerance. The DB guards apply the same combination.
  - `provision_*` gives each new workspace a `mode='none'` policy with self-approval on, since its only member is the owner.
  - If no policy row applies, the strictest one is used: approval required, no self-approval, tolerance 0.
  - Tightening applies at claim; loosening never auto-approves.
  - Adding or swapping a destination creates a row with no approval (fail-closed). Removing one voids nothing.
- A grant never schedules without a human approval, even under policy `none` (`trg_dest_guard`, `authorize()`); this is how ADR-0027's 'approved/exempt' applies to grants. A standing approval is a person's approval given ahead of time and is the one exception to approving the frozen content.
- **Standing approval ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md)):** one API key, one channel, a window of at most 90 days from the grant, a daily cap; blind to the content.
  - Granted only by a person in a session with step-up who may approve on the channel (`approvals:decide`, self-approval rule of ADR-0077 for the sponsor); revoked by anyone with `posts:cancel` on the channel, the granter or the sponsor, without step-up. Keys have no route to it; `trg_standing_approval_guard` refuses any actor but a user and allows only a single revoke after the grant.
  - The destination is bound by `standing_approval_id`, with a foreign key over `(id, grant_id, social_account_id)` through `scheduled_by_grant_id`, so a person's reschedule or re-freeze can't keep the cover. `ck_dest_approval_covered` accepts a request or a standing binding.
  - `standing_cover_problem()` holds every live check (not revoked, key alive, granter still qualifies, combined live policy needs at most one approval and allows self-approval for a sponsor granter, scheduled time in the window, cap per workspace-local day under a row lock). The server and `trg_dest_guard` both call it, when the key schedules and at the claim.
  - A failed check refuses the key's call; at the claim it sends the destination to `draft`/`approval_voided`, or to `blocked`/`policy_denied` once its main item is live ([ADR-0085](../adr/0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md)). Revoking it or its key does the same at once for scheduled destinations. The granter and the sponsor are notified of each use and each loss; every grant, revoke and use is audited with `standing` as the source.
  - Never on a channel whose provider needs consent, such as TikTok ([ADR-0087](../adr/0087-tiktok-posts-need-a-persons-consent.md)): the grant is refused (`422`, `cannot_schedule` at `body.channelId`).
- **Consent (TikTok):** the privacy, interaction and disclosure choices are a person's consent, stored in the insert-only `destination_consents` per destination and content hash, never in `settings` ([ADR-0087](../adr/0087-tiktok-posts-need-a-persons-consent.md)).
  - Only a person writes it: with an approve decision (`approvals:decide`, 12 h recent auth, the self-approval rules below) or with a schedule from a session (`posts:schedule`). No content write path or MCP tool takes it; a key that sends `consent` to a schedule route gets `403 forbidden`, and the table's insert trigger refuses any actor but `user:`. A reviewer can't consent, so a reviewer can't approve a request holding such a destination.
  - It counts only while its hash equals the destination's frozen hash, and, for a destination bound to an approval, only when it came from that request. Scheduling without one is `preflight_failed` (`setting_required`); at the claim the destination goes to `draft`/`approval_voided`.
- **Who can decide:**
  - The requester's own decision is refused, and their approval never counts, unless both the live policy and the request's snapshot allow self-approval (`authorize()` and trigger). On a request an API key opened, the key's sponsor is the requester ([ADR-0077](../adr/0077-key-sponsor-is-the-requester-for-self-approval.md)).
  - User approvals need a session authenticated in the last 12 h. `POST /v1/auth/reauthenticate` refreshes it with the password; 5 failures revoke the session.
- **Review links ([ADR-0016](../adr/0016-client-review-links.md), [ADR-0090](../adr/0090-what-a-reviewer-sees-and-decides.md)):**
  - An explicit post set (`review_link_posts`); the `kro_rvw_` token is shown once, and is exchanged for a `__Host-` cookie.
  - Made by a member in a session only. A deciding link (`can_decide`) needs `can_approve`, step-up and working mail; the invitee's email can't be a member's.
  - Deciding needs an email OTP; a correct one verifies the reviewer's cookie session for 12 h.
  - 5 failed OTPs lock the link; links last ≤ 90 days and are revocable, and a revoke ends their sessions at once.
  - Reviewer uniqueness is checked on the normalized email, the same normalization as members'.
  - Reviewer approvals count only where the policy's `allow_reviewer_links` allows them (off by default; every source must allow it). Each decision re-checks the link, the creator's `can_approve` and access, the policy, and that the invitee isn't a member; an approval already given stops counting when one of these fails before the request closes (expiry aside), and the database guard backs it.
  - A reviewer's approval counts as the link creator's for the self-approval rule and for the approval count: a member's own approval and those through all their links are one vote. A reviewer never edits, consents or grants a standing approval.

## Agents & AI (ADR-0012, ADR-0030, ADR-0039)

- **Agent taint:** `app.actor` → trigger → `posts.agent_dirty`.
  - The revision is tainted and `agent_content` is sticky on the destination.
  - `CHECK agent_content → approval_required`.
  - A human saving a checkpoint does not launder agent content.
- **MCP tools (ADR-0072, ADR-0086):** `get_brand_context`, `list_channels`, `list_account_groups`, `draft_campaign`, `update_draft`, `add_media_from_url`, `validate_draft`, `preview_post`, `request_approval`, `schedule_approved_post`, `get_publish_status`, `cancel_scheduled_post`, `get_post_metrics`, `list_posts`, `get_channel_queue`, `reschedule_post`, `unschedule_post`, `list_media`, `get_channel_metrics`.
  - The ★ tools of ADR-0030 (`draft_campaign`, `update_draft`, `add_media_from_url`, `request_approval`, `schedule_approved_post`) and of ADR-0086 (`reschedule_post`, `unschedule_post`) require an `idempotencyKey` argument, else `idempotency_key_required`; `cancel_scheduled_post` takes one optionally and makes one up without it. MCP keys are kept 7 days, REST keys 24 h.
  - Third-party text is returned wrapped as `{untrusted:true, source, text}`: `source: 'provider'` for channel names and setting labels, `source: 'post'` for post titles, excerpts and text (a post can hold feed or imported text), for saved texts in `get_brand_context`, for tag names in `list_posts` and for media alt text in `list_media`. Tools that return a post return its status, not its content; `preview_post` shows the text, and `list_posts` each post's wrapped excerpt (ADR-0086).
  - A post status result carries `approval`, the request id, state and post version of the post's newest approval request (`null` without one), so a key can see whether its request is open, approved or rejected; REST posts carry the same field with `resolvedAt`.
  - There are no approve, publish_now, delete, connect, settings, grant, standing-approval or media-upload tools; an agent with files uploads through the REST route (ADR-0086).
  - **Endpoint:** `POST /v1/workspaces/:workspaceId/mcp` (`mcp.endpoint`), Streamable HTTP without sessions and with JSON answers only (no SSE, no stdio); `GET`/`DELETE` get 405. One JSON-RPC message per request (no batches); protocol versions are the SDK's `SUPPORTED_PROTOCOL_VERSIONS`, reviewed on every SDK upgrade. An API key (the same `kro_` bearer as REST) or an OAuth `access` token issued for this workspace's MCP URL, either needing `posts:read`; a session cookie gets 401, and every 401 carries `WWW-Authenticate: Bearer realm="kronaut", resource_metadata="<origin>/.well-known/oauth-protected-resource/v1/workspaces/<id>/mcp"` (ADR-0088). Before the body is read or the key looked up, a request whose host (URL or `Host` header) isn't `KRONAUT_PUBLIC_URL`'s, or whose `Origin` is present and isn't its origin, gets 403, so a LAN, Tailscale or `localhost` address can't reach MCP.
  - **Agent sign-in (ADR-0088):** Kronaut is its own OAuth 2.1 authorization server for this route, for public clients with PKCE `S256` only.
    - **Discovery:** `GET /.well-known/oauth-protected-resource/v1/workspaces/:workspaceId/mcp` names the MCP URL, the instance origin as authorization server and the grantable scopes; the bare `/.well-known/oauth-protected-resource` answers 404, because a resource is one workspace. `GET /.well-known/oauth-authorization-server` lists the endpoints below.
    - **Endpoints:** `POST /v1/agent-auth/register` (RFC 7591, JSON, no secret issued, 503 past 10,000 never-consented clients), `POST /v1/agent-auth/token` (`authorization_code`, `refresh_token`) and `POST /v1/agent-auth/revoke` (RFC 7009), the last two form-encoded. They are public, answer RFC 6749 errors (`{"error": "invalid_grant", …}`), and are bound like `mcp.endpoint`: a foreign host or `Origin` gets 403. The consent page `/agent-auth/authorize` and its submit are not built yet, so no client can complete a sign-in.
    - **Tokens:** an `access` token works only on the consented workspace's MCP route and the routes its tools run; on any other route it gets 401.
  - **Tools are routes:** each tool runs one REST route from the registry in-process (`ctx.dispatch`, never over the network) with the caller's `Authorization`, so authentication, the key's rate-limit bucket, `authorize()` (scopes ∩ sponsor role ∩ resource access, approvals), idempotency and the response check are the route's. A tool's input is the route's path params plus `body` (the route's Zod body) and, where the route has a query schema, an optional `query` object of strings (ADR-0086); its scope is the route's action. `tools/list` shows only the tools `authorize()` allows the key at entry (its scopes ∩ its sponsor's current role; resource access stays per call), and calling a hidden one is an unknown tool. Each tool call takes one rate-limit token for the MCP request and one for each route it runs; a route over the limit becomes the tool error `rate_limited` with `details.retryAfterSeconds`, while an MCP request over it gets HTTP 429 with `Retry-After`.

    | Tool | Route | Scope |
    |---|---|---|
    | `get_brand_context` | `brands.list`, then `channels.list` and `saved_texts.list` (each part left out and named in `omitted` without its scope) | `brands:read` |
    | `list_channels` | `channels.list` | `channels:read` |
    | `list_account_groups` | `groups.list` | `groups:read` |
    | `draft_campaign` | `posts.create` | `posts:draft` |
    | `update_draft` | `posts.update` | `posts:draft` |
    | `add_media_from_url` | `media.import_create`, then `media.import_get` | `media:write` |
    | `validate_draft` | `posts.preflight` | `posts:read` |
    | `preview_post` | `posts.preflight` | `posts:read` |
    | `request_approval` | `posts.request_approval` | `posts:submit` |
    | `schedule_approved_post` | `posts.schedule` | `posts:schedule` |
    | `get_publish_status` | `posts.get` | `posts:read` |
    | `cancel_scheduled_post` | `posts.cancel` | `posts:cancel` |
    | `get_post_metrics` | `analytics.post_metrics` | `analytics:read` |
    | `list_posts` | `posts.list` | `posts:read` |
    | `get_channel_queue` | `channels.queue` | `channels:read` |
    | `reschedule_post` | `posts.reschedule` | `posts:schedule` |
    | `unschedule_post` | `posts.unschedule` | `posts:schedule` |
    | `list_media` | `media.list` | `media:read` |
    | `get_channel_metrics` | `analytics.channel_metrics` | `analytics:read` |

  - **Contract:** each tool has an `outputSchema` from one Zod schema in `actors/mcp/results.ts` that also builds its result, and annotations (`readOnlyHint` on the reads, `destructiveHint: true` on `cancel_scheduled_post` and `false` on every other write, `idempotentHint` on the ★ tools). `actors/mcp/tools-list.test.ts` snapshots the whole `tools/list` output.
  - **Limits:** the body holds one message and at most 1 MiB. A tool result over 512 KiB becomes the tool error `payload_too_large`, never a truncated result. A tool call that takes over 30 s answers `unavailable`, and a whole request over 35 s gets HTTP 503; the route keeps running to completion and only its answer is dropped, so a ★ tool retried with the same key gets the stored result. MCP cancel notifications are ignored. A tool whose route has a query schema takes an optional `query` object of strings, passed to the route as search parameters unparsed; a paging route's `nextCursor` comes back as is (ADR-0086).
  - **Audit:** each tool call logs `mcp tool call` with the tool, the grant id, the outcome, the error code and the duration, never arguments or text. A route a tool runs writes its audit events with `surface = 'mcp'` and `tool` set.
  - **Errors:** a route's problem details come back as a tool result with `isError: true` and the same `{error: {code, message, details, requestId}}` as text, without `structuredContent`; a failure inside the MCP layer is a generic `internal`. Never a stack trace or a secret (`actors/mcp/mcp.db.test.ts` covers TEN-01, SEC-01 and INJ-02).
- **Server-side AI:** has zero tools and returns Zod-structured drafts only. It never sees credentials, and LLM hosts are allowlisted in egress.

## Also

- **Idempotency (ADR-0040):** every mutating write, UI included, goes through `idempotency_keys(workspace_id, actor_key, key)`. Same key with a different body → 409.
- **Audit (ADR-0015):**
  - insert-only (`REVOKE UPDATE, DELETE`), `occurred_at` = transaction time, monthly partitions
  - ids and codes only, no content or tokens
  - `maintain_audit_partitions` runs daily from the app cron: it creates partitions two months ahead, drops those past 400 days, nulls `ip_prefix`/`ua_hash` after 90 days and reports the default partition's row count, which must be 0 (ADR-0045)
  - `audit_seals` is filled by a Phase 2 job; `ip_prefix`/`ua_hash` sit outside the seal hash
- **Credentials (ADR-0021):**
  - a per-row DEK with AES-256-GCM, wrapped by `KRONAUT_KEK_<v>`
  - AAD = `aad_v|credential_id|workspace_id|provider`
  - KEK rotation re-wraps DEKs only
  - webhook secrets rotate with a `previous_secret` overlap of 24 h; both are sealed with AAD `endpoint id|workspace id|webhook_endpoint` (ADR-0069)
- **Entitlements (ADR-0019):** a single `entitlements.check()` in the service layer at 5 points, with conditional counter UPDATEs. Self-host is unlimited. Checking `MODE==='saas'` is banned outside the entitlements module.
- **CF Access fail-closed:** the app verifies `Cf-Access-Jwt-Assertion` (aud + JWKS) when `ACCESS_AUD` is set.
  - **Checks:** RS256 against the team JWKS (`https://<ACCESS_TEAM_DOMAIN>/cdn-cgi/access/certs`), `aud` contains `ACCESS_AUD`, `iss` is the team domain, and `exp`/`nbf` hold with 60 s leeway. `jose` verifies; the JWKS is fetched through `packages/egress` and handed to `jose` as a local key set.
  - **Scope:** every app-role request except `GET /healthz` and `GET /readyz` (probes from inside the network) and `GET /oauth/<provider>/<name>`, the public provider documents that providers fetch server-to-server (ADR-0053). Also exempt are the Meta callbacks `POST /v1/meta/<provider>/deletion|deauthorize` and `GET /v1/meta/deletion/<code>` (ADR-0057), which verify a signed request instead. With `ACCESS_EXEMPT_AGENT_AUTH=true` (ADR-0088), the agent-auth token, register and revoke routes, both OAuth `/.well-known` documents and `POST /v1/workspaces/<id>/mcp` without an assertion are exempt too; the OAuth token or API key alone protects them. A tool's in-process route call is not checked again, because its MCP request already passed the gate. The Access application needs a matching bypass policy for `/oauth/*` and `/v1/meta/*`. The media role never checks it, since providers fetch media directly. A missing or invalid assertion gets one generic 403 before routing; the reason is logged at warn, never the token.
  - **Keys:** fetched at boot, and boot fails without them. They are refetched hourly, and immediately on an unknown `kid` (at most once per 60 s); a failed refetch keeps the last good set.
  - **Identity:** Access is an outer gate only. The session or grant is still required, and the Access identity is not matched to the user.
- **Owner mode:**
  - The registration route is registered only when entitlements enables registration; the `MODE` check will live in `apps/server/src/entitlements/` (planned; there's no registration route or `MODE` check yet).
  - `kronaut user create --owner --email <e> --name <n> --workspace <name> --timezone <tz>` creates the owner without a password, provisions the organization and workspace (`provision_organization`), and prints the same one-time link as a reset.
  - `kronaut user reset-password <email>` prints a 15-min one-time link and revokes every session of the user. No CLI command takes a password, on argv or stdin.
  - **The one-time link** is `<KRONAUT_PUBLIC_URL>/reset-password#token=…`; `POST /v1/auth/password {token, password}` (public) consumes it, and the web page comes with the Phase 1 UI.
    - The token is stateless, so it needs no table: an HMAC under a `KRONAUT_SECRET` purpose key over the user id, the expiry (now + 15 min) and a hash of the user's current `password_hash` (empty when unset).
    - Setting a password changes that hash, so a link works once and every older link dies with it.
    - Consuming it checks the signature, expiry and binding, runs the password policy, sets the hash, deletes the user's sessions and writes `user.password_reset`. Any bad, expired or used token gets one generic 400.
  - The user commands run on `KRONAUT_DATABASE_URL` (app role) acting as that user; `restore-complete` and `release` run on `KRONAUT_OPERATOR_DATABASE_URL` (a login granted `kronaut_operator`, ADR-0056).
  - Each user command writes a `security_events` row: `cli.user_created` or `cli.password_reset_issued`. `instance_mark_restored()` and `instance_release()` write their own `instance.*` rows. The link goes to stdout only; it is never logged, and no event carries the token.
- **Account self-service:**
  - `POST /v1/auth/password/change` checks the current password under the same session lock and 5-failure lockout as `POST /v1/auth/reauthenticate` (a wrong one is 422, the fifth revokes the session). Like re-login, it refuses accounts with two-factor sign-in (422 `two_factor_unavailable`, counted as a failure) until a second-factor check exists; success keeps the current session, revokes every other session of the user and writes `user.password_changed`.
  - `PATCH /v1/me` changes only the caller's own `users` row (display name and `ui_locale`), as the user actor under RLS `self_only`.
- **Supply chain:** `--frozen-lockfile`, an `onlyBuiltDependencies` allowlist, `minimumReleaseAge ≥ 7d`, and a prod dependency budget gate.
- **CI security gates:** CodeQL (default setup), Dependency Review on PRs (fails on moderate+), gitleaks (`.gitleaks.toml`), zizmor on `.github`, and a Trivy scan of the built image (a PR fails on a HIGH/CRITICAL finding with a fix only when the base branch tip it merges into lacks it; pushes to main fail on any; see `tools/image-scan/run.test.ts`). OpenSSF Scorecard runs weekly. Scanners run from digest-pinned images, not third-party actions; Dependabot doesn't see images pinned in `run:` steps or in `tools/image-scan/check.ts`, so those are bumped by hand.
- **Security test suite:** the [33 security tests](../reference/security-tests.md) and the [reliability matrix](../reference/reliability-tests.md) are CI gates. The 50 schema smoke checks become CI tests against `packages/db/schema/v1.sql`.
