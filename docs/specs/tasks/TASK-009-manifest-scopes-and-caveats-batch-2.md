---
id: TASK-009
prd: PRD-004
title: Declare auth.scopes and setupCaveats for every provider, require scopes for OAuth, add trial_access
kind: logic
depends_on: []
touches:
  - packages/core/src/setup-caveats.ts
  - packages/core/src/index.test.ts
  - packages/providers/src/_kit/conformance.ts
  - packages/providers/src/_kit/conformance.test.ts
  - packages/providers/src/registry.test.ts
  - packages/providers/src/bluesky/manifest.ts
  - packages/providers/src/bluesky/oauth.ts
  - packages/providers/src/discord/manifest.ts
  - packages/providers/src/discord/connect.ts
  - packages/providers/src/discord-bot/manifest.ts
  - packages/providers/src/discord-bot/connect.ts
  - packages/providers/src/facebook/manifest.ts
  - packages/providers/src/facebook/oauth.ts
  - packages/providers/src/linkedin/manifest.ts
  - packages/providers/src/linkedin/oauth.ts
  - packages/providers/src/mastodon/manifest.ts
  - packages/providers/src/mastodon/api.ts
  - packages/providers/src/pinterest/manifest.ts
  - packages/providers/src/pinterest/oauth.ts
  - packages/providers/src/pinterest/boards.ts
  - packages/providers/src/pinterest/endpoints.ts
  - packages/providers/src/threads/manifest.ts
  - packages/providers/src/threads/oauth.ts
  - packages/providers/src/youtube/manifest.ts
  - packages/providers/src/youtube/oauth.ts
  - packages/contract/openapi.json
  - packages/sdk/src/gen/**
  - apps/web/src/lists/system/provider-apps/guide.tsx
  - apps/web/src/lists/system/provider-apps/guide.test.tsx
  - apps/server/src/actors/system/provider-apps.db.test.ts
  - packages/i18n/messages/system/en.json
  - packages/i18n/messages/system/sk.json
  - packages/i18n/messages/system/cs.json
  - packages/i18n/src/paraglide-system/**
  - docs/architecture/03-provider-contract.md
interface:
  - module: packages/core/src/setup-caveats.ts
    change: modify
    signature: "export const SETUP_CAVEAT_KINDS = ['app_review', 'business_verification', 'paid_usage', 'test_mode_token_expiry', 'legal_entity', 'login_availability', 'trial_access'] as const;"
  - module: packages/providers/src/bluesky/manifest.ts
    change: add
    signature: "export const BLUESKY_SCOPES = ['atproto', 'transition:generic'] as const;"
  - module: packages/providers/src/discord/manifest.ts
    change: add
    signature: "export const DISCORD_SCOPES = ['webhook.incoming', 'guilds'] as const;"
  - module: packages/providers/src/discord-bot/manifest.ts
    change: add
    signature: "export const DISCORD_BOT_SCOPES = ['bot'] as const;"
  - module: packages/providers/src/facebook/manifest.ts
    change: add
    signature: "export const FACEBOOK_SCOPES = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement', 'pages_manage_engagement', 'read_insights'] as const;"
  - module: packages/providers/src/linkedin/manifest.ts
    change: add
    signature: "export const LINKEDIN_SCOPES = ['openid', 'profile', 'w_member_social'] as const;"
  - module: packages/providers/src/mastodon/manifest.ts
    change: add
    signature: "export const MASTODON_SCOPES = ['read:accounts', 'read:statuses', 'write:statuses', 'write:media'] as const;"
  - module: packages/providers/src/pinterest/manifest.ts
    change: add
    signature: "export const PINTEREST_SCOPES = ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read'] as const;"
  - module: packages/providers/src/threads/manifest.ts
    change: add
    signature: "export const THREADS_SCOPES = ['threads_basic', 'threads_content_publish', 'threads_manage_replies', 'threads_manage_insights'] as const;"
  - module: packages/providers/src/youtube/manifest.ts
    change: add
    signature: "export const YOUTUBE_SCOPES = ['openid', 'https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'] as const;"
  - module: packages/providers/src/pinterest/endpoints.ts
    change: add
    signature: "export const API_BASE = 'https://api.pinterest.com/v5'; (moved from pinterest/oauth.ts, which re-exports it unchanged)"
  - module: packages/providers/src/_kit/conformance.ts
    change: modify
    signature: "export function conformanceProblems(manifest: ProviderManifest, runtime: ProviderRuntime): string[] (unchanged signature; new problem 'auth scopes must be declared')"
acceptance:
  - 'SETUP_CAVEAT_KINDS ends with "trial_access" (seven kinds, the first six unchanged); conformanceProblems accepts a trial_access caveat and reports "auth scopes must be declared" for a manifest with auth.kind "oauth" and no auth.scopes, in the place where "auth scopes must be non-empty and unique" is reported today; a manifest with auth.kind "page_token" or "bot_token" and no auth.scopes gets no scope problem.'
  - 'registry.test.ts asserts that every provider passes conformance, that exactly these providers declare auth.scopes, with exactly the PRD-004 lists in order: bluesky, discord, discord_bot, facebook, instagram, linkedin, mastodon, pinterest, threads, x_com, youtube; and that exactly these declare setupCaveats, with exactly these values in order: facebook [app_review, business_verification], instagram (unchanged), pinterest [trial_access], threads [app_review], x_com (unchanged), youtube [test_mode_token_expiry, app_review], each new one with checked "2026-11-30".'
  - 'For every provider that declares auth.scopes, the scope its connectStart sends (the authorize URL scope parameter, for bluesky the scope field of the pushed authorization request) split on commas and spaces equals auth.scopes in order; every existing provider test passes without edits, so consent URLs, Mastodon app registration, Threads'' retry without insights and YouTube''s required-scope check are unchanged.'
  - 'GET /v1/workspaces/:workspaceId/system/provider-apps returns facebook, pinterest, threads and youtube with the setupCaveats and every listed provider with its auth.scopes above (bluesky, discord, discord_bot, facebook, linkedin, pinterest, threads, youtube no longer null); the regenerated SDK caveat kind union includes "trial_access"; in the web guide a trial_access caveat shows the PRD-004 English message followed by "Checked <date>".'
  - 'system_guide_caveat_trial_access exists in the system en, sk and cs catalogs with the PRD-004 English string; docs/architecture/03-provider-contract.md lists the seven kinds and states that conformance requires auth.scopes for auth.kind oauth (ADR-0073, ADR-0074); `pnpm check` passes.'
if_unsure:
  - 'Follow TASK-003 exactly for the pattern: the named literal const lives in manifest.ts and is auth.scopes; the runtime file keeps its exported name and points it at that const (for example `export const SCOPES = FACEBOOK_SCOPES` in facebook/oauth.ts, `export const SCOPE = BLUESKY_SCOPES.join('' '')` in bluesky/oauth.ts, `export const SCOPES = MASTODON_SCOPES` in mastodon/api.ts); never import a runtime file from manifest.ts.'
  - 'Threads keeps REPLIES_SCOPE and INSIGHTS_SCOPE in capabilities.ts with their values; THREADS_SCOPES may hold the literals. YouTube keeps REQUIRED_SCOPES, derived from YOUTUBE_SCOPES by filtering out ''openid'' (ADR-0073).'
  - 'Discord: discord/connect.ts builds its scope from DISCORD_SCOPES; discord-bot/connect.ts builds `scope` from DISCORD_BOT_SCOPES joined with a space; the permissions bitmask stays where it is.'
  - 'The consent check runs connectStart as TASK-003''s test does; for bluesky and mastodon reuse the scripted HTTP of their runtime.test.ts connectStart cases (bluesky reads scope from the recorded PAR request body; mastodon needs an app with an instance host).'
  - 'Put scopes last in auth and setupCaveats after the last optional flag, as instagram and x_com do. Dates come from docs/reference/provider-facts.md section "Network app setup" and P2/P9; if a value there differs from this task, stop and report.'
  - 'The web caveat map in guide.tsx gains trial_access, read through the system catalog import guide.tsx already uses; add the message to the system catalogs and regenerate them with `pnpm --filter @kronaut/i18n i18n`; regenerate openapi.json and the SDK with `pnpm gen:api`; never hand-edit generated files.'
  - 'Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address); flag both for the owner''s eye-check in the PR.'
  - 'guide.test.tsx: the only change is a trial_access entry in CAVEAT_TEXT with the PRD-004 English string; its "gives every caveat kind its own message" test then covers the new message. Do not edit testing.ts.'
  - 'packages/core/src/index.test.ts: the only change is the setup-caveat-kinds test, renamed from six to seven kinds with "trial_access" appended to its expected list.'
  - 'apps/server/src/actors/system/provider-apps.db.test.ts: change the bluesky case to scopes ["atproto", "transition:generic"] (still no caveats) and add one case pinning pinterest to its five scopes as a literal array (apps/server cannot import PINTEREST_SCOPES; @kronaut/providers exports only failure, manifests and runtime) and setupCaveats [{kind: "trial_access", checked: "2026-11-30"}]; this is the route check for acceptance 4. Build the pinterest case on its own registry with routesFor(registry([''pinterest'']), BASE), as the only-mastodon case does, so REGISTRY_IDS and the list test stay unchanged. Change nothing else there.'
  - 'Pinterest import cycle: pinterest/manifest.ts imports boards.ts, which imports API_BASE from oauth.ts, so oauth.ts importing manifest.ts would form a cycle (pnpm fallow fails, and SCOPES would be read before manifest.ts runs). Move API_BASE into the new pinterest/endpoints.ts, have boards.ts import it from there, and have oauth.ts re-export it (`export { API_BASE } from ''./endpoints.ts''`) so analytics.ts, media-upload.ts, pin.ts, verify.ts and video.ts need no change. No other provider has such a cycle; run `pnpm fallow` to confirm none is added.'
  - 'Conformance fixture: give the base MANIFEST in conformance.test.ts `auth.scopes: [''read'']` so existing cases keep their expected problems; build the "oauth without scopes" case by omitting it, and add a page_token case without it that gets no scope problem; the "reports every inconsistency" case keeps its strings.'
  - 'Consent check inputs per provider, inside registry.test.ts: discord_bot needs app.botToken (for example ''bot-1''), mastodon needs app.instanceHost (for example ''mastodon.example''), bluesky has no login hint, so connectStart reads the entryway: script [authServer(ENTRYWAY), { method: ''POST'', url: `${ENTRYWAY}/oauth/par`, status: 201, json: { request_uri, expires_in } }], use testApp(await clientKey(..), [publicJwk]) and REDIRECT_URI from bluesky/testing.ts (Bluesky rejects the shared CONNECT_INPUT redirect), and read scope with formOf(http.calls.at(-1)?.body).'
  - 'pnpm --filter @kronaut/i18n i18n recompiles every group; commit only the paraglide-system output, and stop and report if any other group''s compiled files change.'
  - 'docs/architecture/03-provider-contract.md: update both bullets fully: the seven kinds, the oauth requirement, and which providers set auth.scopes and setupCaveats now (replacing "Instagram and X set it" and the per-provider caveat sentence).'
  - 'In pinterest/manifest.ts, setupCaveats goes last, after accountSettingOptions.'
out_of_scope:
  - Changing any file outside touches.
  - Guide steps for any provider (TASK-010 to TASK-012).
  - Changing any provider's consent request, granted-scope handling or availability.caveatKey.
  - Making auth.scopes required in the ProviderManifest type.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/system/en.json
    entry: system_guide_caveat_trial_access
    change: add
    reason: The trial_access caveat message (ADR-0074); the same key goes into sk.json and cs.json
  - file: packages/contract/openapi.json
    entry: "trial_access in the setupCaveats kind enum of system.provider_apps"
    change: add
    reason: The route's zod enum reads SETUP_CAVEAT_KINDS
---

# TASK-009: Declare auth.scopes and setupCaveats for every provider, require scopes for OAuth, add trial_access

## Context

Part of [PRD-004](../PRD-004-network-app-guides-batch-2.md), sections Behaviour (Scopes, Setup caveats), Data and Interfaces. ADR-0073 planned that the second batch makes every `oauth` provider declare `auth.scopes` and conformance require it; ADR-0074 adds `trial_access`. All manifest values for batch 2 land here so the three guide tasks only touch the web.

## Behaviour

- Every provider's consent request asks for exactly what it asks today; the list now lives once, in its manifest.
- Conformance refuses an `oauth` manifest without `auth.scopes`.
- The route returns the new scopes and caveats; the web shows the `trial_access` message wherever a provider declares it (Pinterest's guide arrives in TASK-012; until then the caveat is in the route data only).

## Notes

- The route's response schema reads `SETUP_CAVEAT_KINDS` (`apps/server/src/actors/system/provider-app-routes.ts`), so the enum, `openapi.json` and the SDK follow it without a server code change.
- `guide.tsx`'s `CAVEATS` is a `Record` over the SDK kind union, so the type check fails until `trial_access` has its message.
- Size budgets: run `pnpm --filter @kronaut/web build`, then `pnpm --filter @kronaut/web size`, after `pnpm check`.
