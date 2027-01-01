# Architecture decision records

One-way doors: decisions that are expensive to change once code exists. Anything not listed here is a [two-way door](#two-way-doors) and is decided while building.

**Rules**

- ADRs are immutable once accepted. To change one, add a new ADR that supersedes it and set the old one's status to `Superseded by ADR-NNNN`. `tools/adr-check` holds this in `pnpm gate` and CI: an accepted ADR may change only its status line, once, from `Accepted` to `Superseded by ADR-NNNN` naming a newer ADR file that exists. A superseded ADR keeps its first target; a later revision is named in the newer ADR and in the index below.
- ADRs win over `docs/architecture/` when they conflict. [`packages/db/schema/v1.sql`](../../packages/db/schema/v1.sql) is the normative v1 schema.
- New ADRs use [the template](template.md) and the next free number. An ADR records the decision, not the behaviour that implements it: behaviour lives in code and tests, so it can change without a new ADR. ADRs 0001–0088 were written before this rule and stay as they are.

## Tenancy & data

| ADR | Decision |
|---|---|
| [0001](0001-workspace-is-the-only-isolation-boundary.md) | Workspace is the only isolation boundary |
| [0002](0002-brand-and-location-are-context-not-authorization.md) | Brand and location are context, not authorization |
| [0003](0003-row-level-security-enabled-from-v1.md) | Row-level security enabled from v1 |
| [0004](0004-composite-tenant-keys.md) | Composite tenant keys |
| [0005](0005-uuidv7-internally-prefixed-ids-at-the-api.md) | UUIDv7 internally, prefixed ids at the API |
| [0006](0006-text-with-check-constraints-instead-of-enums.md) | Text with CHECK constraints instead of enums |
| [0023](0023-tenant-scoped-media-storage-keys.md) | Tenant-scoped media storage keys |
| [0024](0024-expand-deploy-contract-migrations.md) | Expand, deploy, contract migrations; amended by 0110 (index builds wait for open transactions) |
| [0041](0041-phase-0-ships-the-full-v1-schema.md) | Phase 0 ships the full v1 schema |
| [0044](0044-least-privilege-global-tables-and-cross-tenant-entry-points.md) | ~~Least-privilege global tables and bounded cross-tenant entry points~~ Superseded by 0048, then 0056: read [0056](0056-least-privilege-global-tables-third-revision.md). Its `provider_apps` grants are partly superseded by 0067 |
| [0046](0046-job-queue-schema-owned-by-the-migration-role.md) | Job queue schema owned by the migration role |
| [0048](0048-least-privilege-global-tables-and-cross-tenant-entry-points-revised.md) | ~~Least-privilege global tables and bounded cross-tenant entry points (revised)~~ Superseded by 0056: read [0056](0056-least-privilege-global-tables-third-revision.md) |
| [0056](0056-least-privilege-global-tables-third-revision.md) | Least-privilege global tables and bounded cross-tenant entry points (third revision); partly superseded by 0069 (what `sweep_due_webhook_deliveries` returns); partly amended by 0092 (the OAuth definer functions; the retention purge also covers `oauth_codes`), 0093 (`sweep_media_imports` joins the entry points) and 0094 (the app's `provider_apps` column grants); amended by 0095 (the credential broker); amended by 0098 (passkey and recovery-code tables); amended by 0106 (team invites); amended by 0107 (deletion and erasure); amended by 0112 (`seal_audit_rows` joins the entry points); amended by 0113 (`auth_sponsored_grants` and `workspace_member_email` join the entry points); amended by 0116 (a copy under a new id); amended by 0117 (the operator role may add security events about server apps and signing keys); amended by 0122 (functions for Meta apps; passed expiries of disabled apps don't count in the renewal sweep); amended by 0123 (`sweep_media_gc` also returns cleared videos; `sweep_workspaces` also drives jobs on stored files) and 0124 (four entry points for media files) |
| [0092](0092-oauth-codes-are-a-tenant-table.md) | `oauth_codes` is a tenant table under `tenant_isolation`; `oauth_clients` stays instance-wide; six OAuth definer functions join the entry points (amends 0056, 0088) |
| [0093](0093-media-imports-sweep.md) | `sweep_media_imports` is an allowlisted entry point: stale and expired media imports for the hourly media GC, ids only, paused with publishing (amends 0056) |
| [0094](0094-provider-apps-workspace-column-grants.md) | The app role may update only the health, client-secret and bot-token columns and `bot_username` of `provider_apps`; row rules unchanged (amends 0056, 0067, 0075); amended by 0095 (the credential broker) |
| [0107](0107-deleting-workspaces-and-erasing-people.md) | Deleting a workspace and erasing a person: the database keeps 7 days to undo, audit rows go with the workspace, an erased person stays as an empty row, a reviewer's decision stays without the address, a deletion log lives outside the database (amends 0015, 0020, 0040, 0045, 0056, 0090, 0106) |
| [0110](0110-index-builds-wait-for-open-transactions.md) | A `CONCURRENTLY` migration waits for open transactions instead of failing after 3 s, and rebuilds an index an earlier run left behind (amends 0024) |
| [0113](0113-two-more-entry-points.md) | `auth_sponsored_grants` (the acting user's own keys and agents in all their workspaces) and `workspace_member_email` (whether an address is a member's, yes or no) are allowlisted entry points (amends 0056) |
| [0117](0117-the-operator-role-records-what-it-changes.md) | The operator role may insert security events about server apps and signing keys, kind and detail only, and can't read or change any; commands that change a server app or a signing key write one with the change (amends 0056) |
| [0122](0122-three-functions-for-metas-apps.md) | Three entry points for Meta apps: switch the Instagram login, count an app's channels, and keep an app's sort; passed expiries of disabled apps don't count in the renewal sweep (amends 0056) |
| [0123](0123-published-videos-can-be-cleared.md) | A workspace can have the originals of published videos deleted after 1 to 365 days; the thumbnail, post and links stay, and Kronaut never promises to get a video back (amends 0020, 0054, 0056) |

## Content & approval

| ADR | Decision |
|---|---|
| [0010](0010-per-destination-content-hash-and-canonicalisation.md) | Per-destination content hash and canonicalisation; amended by 0084 (a standing approval binds no content hash); amended by 0096 (passkey sign-offs); amended by 0129 (the cover of a video) |
| [0011](0011-schedule-bound-as-columns.md) | Schedule bound as columns; amended by 0096 (passkey sign-offs); amended by 0104 (replies and comments can wait) |
| [0012](0012-agent-authorship-derived-in-the-database.md) | Agent authorship derived in the database; amended by 0100 (the mark sits on the post and stays) |
| [0016](0016-client-review-links.md) | Client review links; extended by 0090; amended by 0096 (passkey sign-offs) |
| [0033](0033-post-and-variant-model.md) | Post and variant model |
| [0042](0042-approval-policy-defaults.md) | Approval policy defaults; extended by 0059, amended by 0077; amended by 0096 (passkey sign-offs) |
| [0059](0059-approval-policy-from-the-destinations-brands.md) | Approval policy comes from the destinations' brands (extends 0042); amended by 0077; amended by 0096 (passkey sign-offs) |
| [0084](0084-standing-approval-for-an-api-key.md) | Standing approval for an API key: a person approves ahead of time per key, channel and window (at most 90 days) with a daily cap, blind to content (amends 0010, 0027); amended by 0085 and by 0087 (no standing approval on a channel that needs consent, such as TikTok); amended by 0096 (passkey sign-offs); amended by 0098 (second-factor sign-in); amended by 0106 (team invites); amended by 0111 (restore pause) |
| [0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md) | A partly published destination that loses its standing cover goes to `blocked`, not `draft`; a canceled destination that may have gone out still counts toward the daily cap (amends 0084); amended by 0096 (passkey sign-offs); amended by 0104 (replies and comments can wait) |
| [0087](0087-tiktok-posts-need-a-persons-consent.md) | A TikTok post needs a person's consent: the TikTok choices (privacy, interactions, disclosure) leave `settings` and the hash and are stored per content hash in the insert-only `destination_consents`, written only with a person's approve decision or schedule; no standing approval, `manualOnly`, `creator_info` read live; built for self-hosters too (amends 0043, 0063, 0064, 0084; extends 0036); its review-link note is settled by 0090; amended by 0096 (passkey sign-offs) |
| [0090](0090-what-a-reviewer-sees-and-decides.md) | What a reviewer sees and decides: deciding links only from members who may approve, only where the policy allows them, one email code per 12-hour session, the creator's self-approval rule and one vote per creator, live checks at each decision, never edits or consent (extends 0016, 0028); amended by 0096 (passkey sign-offs); amended by 0098 (second-factor sign-in); amended by 0106 (team invites); amended by 0107 (deletion and erasure); amended by 0129 (reviewers see the cover) |
| [0096](0096-signed-publishing.md) | Nothing publishes without a person's passkey sign-off, checked by the broker of 0095: destination-bound, broker-issued nonces, policy `none` included, standing sign-offs (standing approval, feed, evergreen, series), owner-rooted signer chain, power-granting changes wait 24 h behind broker-sent notices with a withdraw link, report mode first (amends 0010, 0011, 0016, 0027, 0028, 0042, 0058, 0059, 0077, 0084, 0085, 0087, 0090, 0095); amended by 0098 (sign-in passkeys are separate); amended by 0104 (replies and comments can wait); to be amended by 0130 (answers need a sign-off of their own; proposed); amended by 0129 (a video's sign-off covers its cover) |
| [0100](0100-agent-content-stays-agent-content.md) | A post an agent wrote in stays agent-written for good, whatever a person edits later, copies included (amends 0012); amended by 0105 (brand images) |
| [0101](0101-standing-approval-for-a-sign-in-agent.md) | A connected agent (OAuth) can hold a standing approval on the same terms as an API key, granted after the sign-in and ending with the connection; several channels can be granted in one step (amends 0084, 0088); proposed; amended by 0106 (team invites); amended by 0111 (restore pause) |
| [0105](0105-brand-style-and-ready-layouts.md) | A brand stores its logo, colours, fonts and tone, and ready layouts drawn by code turn them into images; one more MCP tool, `make_brand_image` (amends 0030, 0086, 0100) |
| [0130](0130-people-answer-comments-from-the-networks.md) | Kronaut reads comments under posts it published and only a person sends an answer, one at a time and under the channel's approval policy; comments are emptied 48 hours after the network last showed them (amends 0020, 0027, 0096, 0108); proposed |

## Publishing pipeline

| ADR | Decision |
|---|---|
| [0007](0007-eleven-destination-states.md) | Eleven destination states |
| [0008](0008-write-ahead-public-send-marker.md) | Write-ahead public send marker; amended by 0095 (the credential broker); amended by 0129 (setting a cover on a live video may be tried again) |
| [0009](0009-token-refresh-lease.md) | Token refresh lease; amended by 0095 (the credential broker) |
| [0020](0020-restore-quarantine-and-instance-fencing.md) | Restore quarantine and instance fencing; amended by 0107 (deletion and erasure); amended by 0111 (restore pause) and 0115 (webhooks); amended by 0116 (a copy under a new id); amended by 0123 (clearing videos waits); to be amended by 0130 (answers wait; proposed); amended by 0129 (no cover is set after a restore) |
| [0022](0022-provider-rate-buckets-in-postgres.md) | Provider rate buckets in Postgres |
| [0031](0031-outgoing-webhooks.md) | Outgoing webhooks; extended by 0069; amended by 0095 (the credential broker) |
| [0032](0032-providererror-contract.md) | ProviderError contract |
| [0034](0034-delivery-mode-and-manual-reminders.md) | Delivery mode and manual reminders |
| [0058](0058-short-links-swapped-in-at-the-first-claim.md) | Short links swapped in at the first claim; amended by 0095 (the credential broker) and 0096 (passkey sign-offs); to be amended by 0131 (an agent's links wait for the approval; proposed) |
| [0069](0069-outgoing-webhook-delivery.md) | Outgoing webhook delivery: claim lease, retries, auto-disable, session-only management (extends 0031; supersedes in part 0056 and 0040); amended by 0115 (webhooks wait after a restore) |
| [0104](0104-replies-and-comments-can-wait.md) | A reply or first comment can wait up to 24 hours after the part before it; the delay is approved with the text, and what stops a scheduled post stops a waiting part (amends 0011, 0055, 0085, 0096) |
| [0129](0129-a-video-can-have-a-cover.md) | A video can have a cover, a moment of it or an image, approved with the text; where the network takes it only after the video, a cover that fails leaves the post published, is tried again for 24 hours and then reported (amends 0008, 0010, 0020, 0054, 0090, 0095, 0096) |

## Identity, agents & security

| ADR | Decision |
|---|---|
| [0013](0013-access-grants-and-grant-tokens.md) | Access grants and grant tokens |
| [0014](0014-explicit-resource-scope.md) | Explicit resource scope |
| [0015](0015-insert-only-audit-log.md) | Insert-only audit log; amended by 0107 (deletion and erasure) and 0112 (how the log is sealed) |
| [0019](0019-entitlements-boundary.md) | Entitlements boundary; planned |
| [0021](0021-credential-envelope-encryption.md) | Credential envelope encryption; amended by 0095 (the credential broker) |
| [0026](0026-principal-types.md) | Principal types |
| [0027](0027-frozen-scope-vocabulary.md) | Frozen scope vocabulary; amended by 0084 (a live standing approval counts as approved for `posts:schedule`); amended by 0096 (passkey sign-offs); amended by 0125 (`media:copy` for the copy program); to be amended by 0130 (`answers:send`) and 0131 (`audience:read`, `answers:draft` and which scopes go together), both proposed |
| [0028](0028-roles-and-the-approval-flag.md) | Roles and the approval flag; extended by 0090 (who may make a deciding review link); amended by 0096 (passkey sign-offs); amended by 0098 (second-factor sign-in); amended by 0106 (team invites) |
| [0029](0029-single-authorization-function.md) | Single authorization function; how a handler uses a workspace-wide read is set by 0089; which decisions are audited is narrowed by 0103 |
| [0030](0030-frozen-mcp-tool-set.md) | Frozen MCP tool set; extended by 0072 and 0086; amended by 0105 (brand images) and 0128 (analytics summary); to be amended by 0131 (two tools for audience comments; proposed) |
| [0039](0039-server-side-ai-has-zero-tools.md) | Server-side AI has zero tools; the server calls no model today (0118) |
| [0040](0040-idempotency-keys-for-every-write.md) | Idempotency keys for every write; partly superseded by 0069 and 0070; amended by 0107 (deletion and erasure) |
| [0045](0045-audit-partition-maintenance-in-the-database.md) | Audit partition maintenance in the database; amended by 0107 (deletion and erasure) and 0112 (how the log is sealed) |
| [0070](0070-api-key-management-and-rate-limits.md) | API key management and rate limits for our own API (supersedes in part 0040); the OAuth grant flow is set by 0088; amended by 0111 (restore pause); amended by 0119 (refused keys); amended by 0125 (`media:copy`) |
| [0071](0071-deterministic-merge-gate-for-agent-work.md) | Deterministic merge gate for agent work: feature branches, path list, agent identity. Enforcement pending: no `kronaut/review` status and no `AGENTS.md` yet. Planning flow steps 1 and 2 amended by 0083; who merges into `main` to be amended by 0102 (proposed) |
| [0072](0072-mcp-transport-and-auth.md) | MCP transport, authentication and tool contract (extends 0030, 0070); amended by 0086 (query passthrough); authentication and the Access-gate bypass superseded in part by 0088 (a bypass needs `ACCESS_EXEMPT_AGENT_AUTH`) |
| [0073](0073-provider-setup-guides.md) | In-app setup guides for provider apps; registration stays in the CLI (amends 0036); amended by 0074, 0120 (scopes per login) and 0121 (place) |
| [0074](0074-trial-access-setup-caveat.md) | A `trial_access` setup caveat kind for networks that approve apps and start them on reduced access (amends 0073) |
| [0121](0121-network-guides-have-their-own-settings-page.md) | Network setup guides have their own settings page, one page per network, linked from the add-channel dialog (amends 0073) |
| [0075](0075-telegram-workspace-bot.md) | Telegram posts through the workspace's own bot, registered as a workspace app; channels added by username and checked with the Bot API (extends 0061, 0062, 0067); its grant line amended by 0094 |
| [0076](0076-telegram-plain-text-until-marks.md) | Telegram sends plain text without `entities` until the ProseMirror schema has marks; `parse_mode` stays banned (amends 0075) |
| [0077](0077-key-sponsor-is-the-requester-for-self-approval.md) | A key's sponsor is the requester of the key's approval request for self-approval, in `authorize()`, the DB guard and notifications (amends 0042, 0059); amended by 0096 (passkey sign-offs) |
| [0078](0078-egress-is-the-only-network-path.md) | Egress is the only server-side network path: address guard, 30 s provider default, per-request timeout clamped to 10 min; amended by 0125 (the copy program has a client of its own) |
| [0082](0082-declared-connect-path-and-registration.md) | Each provider's manifest declares its connect path (`auth.connect` redirect or chat, with the redirect options on that variant only) and its app registration; server, CLI and web read them (extends 0036); amended by 0120 (login configuration id) |
| [0086](0086-mcp-planning-tools.md) | Six MCP planning tools over existing routes (`list_posts`, `get_channel_queue`, `reschedule_post`, `unschedule_post`, `list_media`, `get_channel_metrics`) and query passthrough; media upload stays REST only (amends 0030, 0072); amended by 0105 (brand images) and 0128 (analytics summary); to be amended by 0131 (two tools for audience comments; proposed) |
| [0088](0088-oauth-sign-in-for-mcp-clients.md) | OAuth sign-in for MCP clients: Kronaut as its own authorization server, PKCE, metadata documents and DCR, owner/admin consent per workspace, tokens only for the MCP route (supersedes in part 0072); amended by 0092 (`oauth_codes` is a tenant table); amended by 0097 (`localhost` redirects); amended by 0111 (restore pause); amended by 0125 (`media:copy` isn't offered); to be amended by 0131 (which scopes go together; proposed) |
| [0089](0089-a-workspace-wide-read-must-apply-its-scope.md) | A workspace-wide read reaches a handler only as a read scope it must use (filter, refuse or a listed entry gate); an unused one fails the request. |
| [0095](0095-credential-broker.md) | A credential broker in its own container is the only runtime holder of the KEK, and every use of a stored secret, publishing included, runs there; the app calls it over a Unix socket, and whatever steers which secret is used, where it goes or what a public step sends is signed or broker-written; a public listener on its own host serves ADR-0096's pages (amends 0008, 0009, 0021, 0031, 0049, 0056, 0058, 0061, 0094); amended by 0096 (passkey sign-offs); amended by 0098 (sign-in passkeys are separate); amended by 0124 (the broker gets the media key); amended by 0129 (the broker may set a cover again) |
| [0097](0097-localhost-is-a-loopback-redirect.md) | An `http://localhost` redirect URI is a loopback redirect like `127.0.0.1` and `[::1]`, port ignored, loopback warning at consent (amends 0088) |
| [0098](0098-second-factor-sign-in.md) | People sign in with a passkey, or a password plus a second factor; mandatory for whoever can publish, approve or change settings; sign-in passkeys are separate from sign-off passkeys; recent authentication for changes that give lasting access (amends 0028, 0056, 0084, 0090, 0095, 0096); amended by 0106 (team invites); amended by 0126 (a new account's mailed link); amended by 0127 (sign-up behind Access) |
| [0099](0099-built-in-assistant-drafts-only.md) | ~~A built-in assistant that only proposes drafts~~ Superseded by 0118 |
| [0118](0118-people-bring-their-own-agent.md) | No built-in assistant: AI writing comes from a person's own agent, at their own cost; the server calls no language model (supersedes 0099) |
| [0103](0103-the-audit-log-records-what-went-through.md) | The audit log records changes; a refused action writes no row and a read needs none (amends 0029) |
| [0106](0106-team-members-join-by-invite.md) | Team members join by a mailed one-time invite, with their second factor set up first; admins manage members who cannot approve, only owners give owner, admin and approval rights; removing someone revokes what acts in their name (amends 0028, 0056, 0084, 0090, 0098, 0101); amended by 0107 (deletion and erasure) |
| [0108](0108-send-again-until-signed-publishing.md) | Until 0096 enforces sign-offs, the broker sends a part that may already be live once more when a person confirms it with "Send again" (amends 0095); to be amended by 0130 (answers to audience comments; proposed) |
| [0109](0109-the-brokers-global-tables.md) | Authenticator secrets get a global table only the broker reads, and the broker role's access to global tables is a fixed list (amends 0056, 0095) |
| [0111](0111-agents-wait-after-a-restore.md) | After a restore, API keys, connected agents and standing approvals do nothing until an owner or admin confirms each one (amends 0020, 0070, 0084, 0088, 0101); amended by 0115 (webhooks) and 0116 (a copy under a new id); amended by 0125 (a copy key also asks about its earlier copies) |
| [0112](0112-how-the-audit-log-is-sealed.md) | The database seals each workspace's audit rows every hour in a chain that outlives them, a copy of each seal leaves the database, and an operator command checks both (amends 0015, 0045, 0056) |
| [0115](0115-webhooks-wait-after-a-restore.md) | After a restore, nothing is sent to a webhook endpoint until an owner or admin confirms it; its events wait (amends 0020, 0069, 0111); amended by 0116 (a copy under a new id) |
| [0116](0116-a-copy-under-a-new-id-is-a-restore.md) | A database that starts under another instance id counts as restored: agents and webhooks wait for a person, sessions and review links end (amends 0020, 0056, 0111, 0115) |
| [0118](0118-refused-api-keys-are-limited-per-address.md) | ~~Refused API keys are limited per client address~~ Superseded by 0119, the same decision under its own number |
| [0119](0119-refused-api-keys-are-limited-per-address.md) | Refused API keys and agent access tokens are limited per client address, 600 a minute, counted in memory (amends 0070) |
| [0124](0124-stored-media-files-are-encrypted.md) | Stored media files are encrypted with a key of their own, and videos are converted in a container without secrets, database or network (amends 0054, 0056, 0095) |
| [0125](0125-a-program-copies-published-posts-to-the-customers-disk.md) | A program on the customer's computer copies published posts to their disk, with a key that can only list them and confirm copies (amends 0027, 0070, 0078, 0088, 0111) |
| [0126](0126-a-new-account-gets-its-password-link-by-mail.md) | A new account's first password link is also mailed, works once and for 72 hours; accounts with a password keep ADR-0098's rule (amends 0098); amended by 0127 (people behind Access make their own account) |
| [0127](0127-people-let-in-by-access-make-their-own-account.md) | With `ACCESS_SIGN_UP=true`, a person whom Cloudflare Access let in makes their own account and empty workspace; the address comes only from Access's signed assertion (amends 0098, 0126) |
| [0128](0128-agents-read-the-analytics-summary.md) | One more read-only MCP tool, `get_analytics_summary`, over `analytics.summary` (amends 0030, 0086) |
| [0131](0131-an-agent-that-reads-strangers-only-drafts.md) | An agent that reads audience comments only drafts: nothing it does is published, scheduled or sent outside before a person looks; two scopes and two MCP tools (amends 0027, 0030, 0058, 0086, 0088); proposed |

## Providers & product

| ADR | Decision |
|---|---|
| [0017](0017-phase-0-gate-bluesky-and-instagram.md) | Phase 0 gate: Bluesky and Instagram |
| [0018](0018-phase-1-provider-set.md) | ~~Phase 1 provider set~~ Superseded by 0052 |
| [0025](0025-owner-first-product-with-agency-seams.md) | Owner-first product with agency seams; amended by 0091 (the licence no longer blocks competing hosting) |
| [0035](0035-bluesky-confidential-oauth-client.md) | Bluesky confidential OAuth client |
| [0036](0036-provider-manifest-contract.md) | Provider manifest contract; amended by 0073, extended by 0079, 0082 and 0087; amended by 0120 (renewal per credential) |
| [0037](0037-analytics-snapshots.md) | Analytics snapshots |
| [0038](0038-localised-provider-errors.md) | Localised provider errors |
| [0043](0043-effective-provider-availability.md) | Effective provider availability; amended by 0087 (TikTok is not hosted-only) |
| [0047](0047-bluesky-client-signing-keys.md) | ~~Bluesky client signing keys~~ Superseded by 0050 |
| [0049](0049-oauth-channel-connect-flow.md) | ~~OAuth channel connect flow~~ Superseded by 0053: read [0053](0053-multi-account-channel-connect.md). App selection partly superseded by 0067; amended by 0095 (the credential broker) |
| [0050](0050-bluesky-client-signing-keys-revised.md) | Bluesky client signing keys (revised). `client_key_id` is already in the frozen `v1.sql`; any later change comes through a migration |
| [0051](0051-per-instance-oauth-apps.md) | Per-instance OAuth apps (Mastodon), extends 0049; partly superseded by 0067; amended by 0114 (one callback address per server) |
| [0052](0052-mvp-scope-cut.md) | MVP scope cut: Phase 1 and Phase 1.1 |
| [0053](0053-multi-account-channel-connect.md) | One connect can add several channels (supersedes 0049); app selection partly superseded by 0067; amended by 0114 (one callback address per server) and 0120 (Instagram Unified Login) |
| [0114](0114-each-server-gets-its-own-callback-address.md) | A network with many servers (Mastodon) has one callback address per server, and a connect finishes only on the address of its own server (amends 0051, 0053) |
| [0054](0054-video-pipeline.md) | Video upload, conversion and publishing; amended by 0123 (an already converted upload) and 0124 (the converter has a container of its own); amended by 0129 (covers) |
| [0055](0055-reply-chains-and-first-comment.md) | Reply chains and first comment, published one item at a time; amended by 0104 (replies and comments can wait) |
| [0057](0057-meta-data-deletion-and-deauthorize-callbacks.md) | Meta data deletion and deauthorize callbacks; amended by 0120 (which channels a callback covers and whose signature counts); amended by 0132 (names, numbers and links go too; what the status page says to a person who asks again) |
| [0060](0060-provider-data-retention.md) | Provider data retention; amended by 0132 (the name on the posts goes too) |
| [0132](0132-a-meta-deletion-takes-the-copies-too.md) | A deletion request through Meta also takes the channel's name on its posts, its numbers and the links to its posts; the posts and Meta's ids stay (amends 0057, 0060) |
| [0061](0061-instance-bot-token.md) | The instance bot token is a second app secret; amended by 0095 (the credential broker) |
| [0062](0062-kronaut-picker-for-providers-without-one.md) | Kronaut picks the channels when the network's dialog can't (extends 0053) |
| [0063](0063-per-account-setting-options.md) | A provider may offer per-account options for a post setting; amended by 0087 (a live options hook for TikTok) |
| [0064](0064-manual-only-providers.md) | A provider may require that a person chooses each post; amended by 0087 (no CSV import scheduling to a consent provider) |
| [0065](0065-pinterest-analytics-storage.md) | Kronaut stores Pinterest analytics despite the no-storage guideline |
| [0066](0066-no-repeat-providers.md) | A provider may forbid repeats and warn on the same text across channels |
| [0067](0067-workspace-provider-apps.md) | A workspace may bring its own provider app (supersedes in part 0044, 0049, 0051, 0053). Its grant amendment applies to 0056, which superseded 0044; the columns are listed in 0094; amended by 0120 (Instagram app choice) |
| [0068](0068-per-provider-analytics-schedule.md) | A provider may set its own analytics schedule |
| [0079](0079-credential-kinds.md) | Four credential kinds: `oauth`, `page_token`, `bot_token`, and `app_password` reserved (extends 0036); amended by 0120 (renewal per credential) |
| [0120](0120-instagram-connects-through-unified-login.md) | New Instagram connections use Meta's Unified Login; channels connected before keep the old login until they are reconnected (amends 0036, 0053, 0057, 0067, 0073, 0079, 0082) |
| [0091](0091-agpl-licence.md) | Kronaut is licensed under AGPL-3.0-only; earlier versions keep FSL-1.1-ALv2; the name isn't licensed; CLA kept for a commercial licence beside it (amends 0025) |

## Code & process

| ADR | Decision |
|---|---|
| [0080](0080-checked-code-structure-rules.md) | Checked code structure rules: tiers, declared feature imports, 25 files per folder, size limits, package boundaries |
| [0081](0081-fresh-session-review-and-public-route-snapshot.md) | Every PR is reviewed in a fresh session; public routes are a committed snapshot |
| [0083](0083-goal-driven-planning.md) | Goal-driven planning: the goal is a file, a maintainer's `goal` issue is the intake, the committed spec is the contract (amends the planning flow of 0071); its line on merging into `main` to be amended by 0102 (proposed) |
| [0102](0102-what-claude-may-merge-into-main.md) | What Claude may merge into `main`: a short list of open paths, five conditions that a script checks, everything else the maintainer's; in effect only once Claude has its own GitHub identity and GitHub enforces the list (amends 0071, 0083); proposed |

## Defaults

Two-way values chosen up front; the owner may override any of them.

| Topic | Default |
|---|---|
| Self-approval | false; onboarding sets true for single-member workspaces ([ADR-0042](0042-approval-policy-defaults.md)) |
| Reschedule tolerance | 0 min ([ADR-0042](0042-approval-policy-defaults.md)) |
| Workspace deletion | deletes the workspace's audit rows too; now fixed by [ADR-0107](0107-deleting-workspaces-and-erasing-people.md). **Legal check before hosted launch** ([Licensing](../architecture/12-licensing.md) checklist) |
| Retention | audit + security events 400 d · attempts 180 d · webhooks 30 d · notifications 90 d · soft-deleted posts 30 d · idempotency 24 h / 7 d MCP |
| Backups | self-host: daily encrypted dump + media, 7 daily + 4 weekly, RPO 24 h. Hosted: PITR 7 d + daily dumps 30 d off-region. Every restore goes through quarantine ([ADR-0020](0020-restore-quarantine-and-instance-fencing.md)) |
| Media GC | originals 30 d after the last reference; renditions 7 d after last use; orphans 7 d |
| Lease timings | publish lease 120 s, heartbeat 30 s, reaper grace 30 s; refresh lease 60 s |
| Async give-up | manifest values. IG/Threads image containers start at Meta's guidance (1/min, ≤ 5 min); Reels/video measured in Phase 0 |
| SLOs | ≥ 99.5% of auto destinations published ≤ 60 s after `scheduled_at` (excluding provider 5xx); **0 duplicates** (any = P1); unconfirmed < 0.5% |

## Two-way doors

These can be changed later without a costly migration, so they are deliberately not recorded as ADRs:

- **Providers:** the order within a phase.
- **Composer and calendar:** layout and preview visuals.
- **Copy and translations.**
- **Queue-slot UX**, plus the UI and timing of brands, groups and locations.
- **Ops screens:** status-page contents and notification channels.
- **Analytics:** chart types. The pull schedule, its defaults and per-provider overrides, is set by [ADR-0068](0068-per-provider-analytics-schedule.md).
- **Review page:** its design.
- **Business:** pricing numbers and tiers, the marketing message, the interview script.
- **Tuning values:** timings in the table above.
