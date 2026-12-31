# Build phases

The order of work comes from the [Goal](../GOAL.md), not from the Status section or the phase lists below. The phases record what exists; "Feature parity" is the old name of Phase 2 and no longer a target.

## Status (2026-12-22)

- **Soak in the background:** one reel a day on a test Instagram professional account, approved by hand. It passes after 5–7 consecutive days with a permalink, no `unconfirmed`, and the conversion done in time. It gates moving a production account to Kronaut, not Phase 2 work.
- **Built, not live-tested:** a standing approval for API keys ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md)): server, schema and web screens (#222). That builds Outcome 3. For agents that sign in ([ADR-0101](../adr/0101-standing-approval-for-a-sign-in-agent.md)) the server and the schema are built and the screens come next.
- **Built for Outcome 1:** the MCP planning tools (#233), the Connect-an-agent screen with its first-run checklist (#234), and the proof judge with its fixed brief (#237, #238; [Agent proof run](../guides/agent-proof-run.md)).
- **Next:** the first-release proof runs from [Goal, What counts as proof](../GOAL.md#what-counts-as-proof). The owner picks two proof networks, connects their test channels and grants the standing approvals; then two agents from different vendors run the brief, and the judge scores each run.
- **Built since:** review links with an email code, comments and decisions ([ADR-0016](../adr/0016-client-review-links.md), [ADR-0090](../adr/0090-what-a-reviewer-sees-and-decides.md)); TikTok with a person's consent ([ADR-0087](../adr/0087-tiktok-posts-need-a-persons-consent.md)); a brand's style and images from ready layouts, on the web and for agents ([ADR-0105](../adr/0105-brand-style-and-ready-layouts.md)); delays for replies and first comments ([ADR-0104](../adr/0104-replies-and-comments-can-wait.md)).
- **Being built:** covers for videos ([ADR-0129](../adr/0129-a-video-can-have-a-cover.md), #524). Choosing, approving and showing a cover is built. Instagram gets it with the reel, YouTube once the video is live. TikTok, Facebook, LinkedIn, Pinterest and Mastodon could take one and come later.
- **Being built:** sign-in with a second factor ([ADR-0098](../adr/0098-second-factor-sign-in.md), #350). Attempt limits, the authenticator app, recovery codes and passkeys are built; the steps up to enforcing it are in [PRD-018](../specs/PRD-018-passkeys.md#what-comes-next).
- **Being built:** the credential broker ([ADR-0095](../adr/0095-credential-broker.md), [PRD-010](../specs/PRD-010-credential-broker.md), #354). Its process runs in the stack and holds the work with webhook signing secrets, the link shortener, connecting channels, the networks' apps, token refreshes, statistics, publishing and authenticator codes; taking the app's rights to read secrets follows.
- **Decided, not built:** the audit seal job ([ADR-0015](../adr/0015-insert-only-audit-log.md), #352), signed publishing on top of the credential broker ([ADR-0096](../adr/0096-signed-publishing.md), #355), the merge gate for agent work ([ADR-0071](../adr/0071-deterministic-merge-gate-for-agent-work.md), #357) and entitlements ([ADR-0019](../adr/0019-entitlements-boundary.md), #359).
- **Decided, not built, a new feature:** team invites, self-hosted and hosted alike ([ADR-0106](../adr/0106-team-members-join-by-invite.md)).
- **Proposed, not built, a new feature:** answering comments from the networks ([PRD-021](../specs/PRD-021-answering-comments.md), #528), Instagram first.
- **Dropped:** a built-in assistant. People connect their own agent instead ([ADR-0118](../adr/0118-people-bring-their-own-agent.md)).
- **Shipped on `main` but not live-tested:** Instagram Reels, Facebook, Threads, LinkedIn, YouTube, X, Pinterest, Discord, Telegram (#182, #185, #186, #187), TikTok; webhooks, API keys and MCP; MCP OAuth sign-in for chat apps (ADR-0088), where whether Meta Muse can connect is still unchecked. Every provider stays `experimental` until it has run live.
- **Phase 2 still open:** Reddit, LinkedIn Page, Google Business Profile; the audit seal job.

**Phase 0: Spine** (gate: **Bluesky + Instagram** image/carousel publish end-to-end, ADR-0017; fallback Bluesky + Mastodon if Meta access is blocked for more than 2 weeks)

- **Repo:**
  - monorepo, LICENSE + NOTICE, signed commits
  - compose
  - **the full `packages/db/schema/v1.sql` + its smoke checks as CI tests** (ADR-0041)
- **Owner tooling:** owner CLI (create/reset/export/import), sessions + CF Access JWT.
- **Platform core:**
  - `defineRoute` + `authorize()`
  - egress
  - envelope credential vault
  - storage + media role, with the public hostname check
- **Publishing:**
  - state machine with CAS + write-ahead + reaper + reconciliation + refresh lease + restore quarantine
  - webhook events written (no UI)
- **Ops and tests:** healthchecks, pino, canary + route-enumeration tests.
- **Measure:** IG container timings and media fetch windows.

**Phase 1: Daily-usable owner MVP** (scope cut in ADR-0052; done)

- **Done:**
  - calendar drag and undo, with Temporal wall-time math
  - approval policy + approval step with step-up
  - needs-action inbox with "Send again"
  - notifications (in-app + SMTP): failed, needs_reauth, expiring, approval requested, awaiting_manual
  - media validation, re-encode and alt text
  - UI and emails in English, Slovak and Czech
  - providers: Bluesky, Instagram (feed/carousel), Mastodon, Threads (text, image, carousel), Facebook Page, LinkedIn personal
  - editor: per-destination variants, basic previews
  - editor: live text counters and text-limit checks
  - nightly backups with the 7 + 4 rotation and a restore test through quarantine
- **App reviews:** start the Meta/LinkedIn/TikTok/Google platform reviews **at the Phase 1 release**; reviews take weeks and require a working product.

**Phase 1.1**

- **Video:** Instagram Reels and video for every provider. Done.
- **Editor:** threads (reply chains) and first comment: done. The remaining platform-mandated UX came with TikTok: done.
- **Media library page.** Done.
- **Ops:** DST tests for the calendar and the provider API version sunset alarm (LinkedIn): done. Jobs admin page: done.
- **Languages:** the CLI in English, Slovak and Czech. Done.
- **AI label:** set `ai_generated` on media and send it to the providers that support it. Done (Instagram, Facebook).

**Phase 2: Feature parity**

- **Providers:**
  - Done: YouTube, X, Pinterest, Discord, Telegram, TikTok (private-only until the app passes TikTok's audit, ADR-0087).
  - Open: Google Business Profile, LinkedIn Page (CMA, needs a legal org), Reddit.
  - Then the long tail on demand: Lemmy, WordPress, dev.to, Hashnode, Medium, Tumblr, Nostr, Farcaster, Slack…
- **Planning and content tools:**
  - Analytics snapshots: done.
  - Queue slots / "add to queue": done.
  - Recurring/evergreen posts: done.
  - Tags, signatures, templates: done.
  - Brand UI and account groups: done.
  - CSV bulk import: done.
  - RSS autopost: done.
  - Short-link adapter (Dub/Kutt): done. Click totals on the post page: done.
- **Collaboration:** review links with comments + OTP: done.
- **Integrations:**
  - Webhooks UI: done.
  - Public API + API keys UI + per-key rate limits: done.
  - MCP (21 tools, with the six planning tools of ADR-0086, `make_brand_image` of ADR-0105 and `get_analytics_summary` of ADR-0128): done.
  - MCP OAuth sign-in for chat apps such as ChatGPT (grant kind `oauth`, ADR-0088): schema and token core, the public discovery, register, token and revoke endpoints, Client ID Metadata Documents, the consent page, Connected agents, the daily dead-grant sweep and OAuth grants in the first-run checklist, built; a live test with a chat app open.
  - AI (per-network rewrite, hashtags, alt text, image generation): dropped, a person's own agent does it (ADR-0118).
- **Admin:**
  - Per-provider **setup guides** with caveats: done as in-app guides (ADR-0073, ADR-0074). Registering an app stays in the CLI.
  - Meta data-deletion callback: done.
  - Audit seal job: open.
- **Locales:** further locales (pl, de, …) on demand.

**Phase 3: SaaS**

- `MODE=saas` registration.
- Organizations with many workspaces (agency = 1 workspace per client).
- Stripe on top of the entitlements seam.
- Location UI.
- Infrastructure: R2 + Worker media, split fetcher + media-worker containers.
- OTel, PWA, a status page.
- RLS stays `ENABLE` with the non-owner role (already in place since Phase 0); there is no FORCE migration.
