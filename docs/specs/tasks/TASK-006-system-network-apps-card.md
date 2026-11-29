---
id: TASK-006
prd: PRD-003
title: Show each network's server-app status on Settings → System
kind: logic
depends_on:
  - TASK-005
touches:
  - apps/web/src/lists/system/settings-page.tsx
  - apps/web/src/lists/system/provider-apps/**
  - packages/i18n/messages/settings/en.json
  - packages/i18n/messages/settings/sk.json
  - packages/i18n/messages/settings/cs.json
  - packages/i18n/src/paraglide-settings/**
  - docs/guides/self-hosting.md
interface:
  - module: apps/web/src/lists/system/provider-apps/queries.ts
    change: add
    signature: "export function providerAppsQuery(client: Client, workspaceId: string) (queryOptions with queryKey ['system-provider-apps', workspaceId], calling systemProviderApps)"
  - module: apps/web/src/lists/system/provider-apps/card.tsx
    change: add
    signature: "export function ProviderAppsCard({ workspaceId }: { readonly workspaceId: string }): ReactNode"
acceptance:
  - 'For a signed-in owner whose /v1/me says instanceAdmin true, /settings/system shows a card titled "Network apps" after the API versions card, with one row per entry of the provider-apps response in its order, each titled with providerUi(provider).name() and carrying exactly one status badge: "Server app active", "Server app misconfigured", "Server app disabled" or "No server app".'
  - 'A row whose workspaceApps is true also shows "Workspaces can register their own app." and a link "Open Own apps" to /settings/workspace-apps; with the fixture x_com {instanceApp: "active", workspaceApps: true} both the badge "Server app active" and the link show, and a row with workspaceApps false shows neither line nor link.'
  - 'The SettingsCard titled "Network apps" always renders; inside it, while the request is pending it shows "Loading…"; when it fails it shows "Something went wrong. Try again." with role alert while the SLO, cron, incidents and API version cards still render; an empty providers list shows "No network on this server needs an app."'
  - Within one visit (one mount of /settings/system), on the success path the page requests /v1/workspaces/<id>/system/provider-apps exactly once; a user who can't read System is still redirected to /settings/account by the existing guard and never triggers that request.
  - The keys system_provider_apps_title, system_provider_apps_empty, system_provider_app_active, system_provider_app_misconfigured, system_provider_app_disabled, system_provider_app_none, system_provider_app_workspace_apps and system_provider_app_own_apps exist in the settings en, sk and cs catalogs with the PRD-003 English strings, docs/guides/self-hosting.md §4 says Settings → System also shows the network apps and their setup guides, and `pnpm check` passes.
if_unsure:
  - Follow ApiVersionsCard and IncidentsCard in apps/web/src/lists/system for SettingsCard, StatusRow, Muted and badge tones; tones are active ok, misconfigured bad, disabled warn, none neutral.
  - Follow systemStatusQuery in lists/system/status.ts for the query options, including staleTime 30_000; a separate query, so one failing does not hide the other cards.
  - Follow IncidentsCard - the SettingsCard with its title always renders, and the loading, error and empty texts sit inside it.
  - The secondary line ("Workspaces can register their own app.") goes in Muted; the "Open Own apps" link is a plain TanStack Router Link.
  - Use TanStack Router's Link for /settings/workspace-apps.
  - Put the new files in apps/web/src/lists/system/provider-apps/ (a sub-domain of system); tests sit beside them.
  - Export only what another file imports; fallow fails on unused exports.
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-settings.
  - Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address; "sieť" / "síť" for network); say in the PR that the owner should eye-check them.
  - If the change would need a line in tools/lint/feature-imports.json or a higher budget in apps/web/.size-limit.js, stop and report.
  - 'Keep the app''s query retry policy; test the error state with a 4xx answer so it shows without retries, and assert the request count only on the success path.'
  - 'In docs/guides/self-hosting.md line 128, extend the existing second sentence (what Settings → System shows) with the network apps and their setup guides; no new bullet.'
  - 'For sk and cs "Open Own apps", reuse the wording of the existing sk and cs settings_workspace_apps_nav for "Own apps".'
  - 'Create apps/web/src/lists/system/provider-apps/testing.ts with full SystemProviderAppsResponse[''providers''][number] entries (scopes null, setupCaveats [], placeholder callbackUrl and command): x_com with instanceApp ''active'' and workspaceApps true, and at least one row with workspaceApps false. TASK-008 extends it.'
  - 'Run `pnpm --filter @kronaut/web build` before `pnpm --filter @kronaut/web size`.'
  - 'The error-state test answers 403 or 404, never 401 (a 401 triggers the session-expiry handling).'
  - 'The doc sentence on self-hosting line 128 reads exactly: "Settings → System then shows the publishing SLOs, background jobs, provider incidents, API version sunsets, and the network apps with their setup guides."'
out_of_scope:
  - Changing any file outside touches.
  - The guide panel (steps, callback URL, scopes, caveats, command, copy buttons); that is TASK-008.
  - Changing the System status cards, the settings guard, the settings nav or the Own apps page.
  - A new route, route file or page.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/settings/en.json
    entry: system_provider_apps_title, system_provider_apps_empty, system_provider_app_active, system_provider_app_misconfigured, system_provider_app_disabled, system_provider_app_none, system_provider_app_workspace_apps, system_provider_app_own_apps
    change: add
    reason: Copy of the Network apps card (PRD-003 UI); the same keys go into sk.json and cs.json
---

# TASK-006: Show each network's server-app status on Settings → System

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), section UI (Network apps card). ADR-0073 puts the provider apps under Settings → System with two separate fields per provider: the server app's status and whether a workspace may bring its own app. This task renders the `system.provider_apps` route from TASK-005 as a card on the existing System page. TASK-008 adds the guides inside it.

## Behaviour

- The card sits on the existing System page, after `ApiVersionsCard`, inside the same workspace check the page uses today.
- Each row: title = network name, one status badge, and for a `workspaceApps` provider the line and the Own apps link. X can show an active server app and the Own apps link at once.
- States: loading, error (role alert, generic text), empty, as in the PRD.

## Notes

- `apps/web/src/lists/system/settings-page.tsx` renders `SystemStatusCards`; mount `ProviderAppsCard` beside it so a failing status query does not hide it, and the other way round.
- Web tests mount the app through `createApp` and `createMemoryHistory({ initialEntries: ['/settings/system'] })` with a fake `fetch`, as `apps/web/src/pages/settings/settings.test.tsx` does. `/v1/me` answers `instanceAdmin: true` and role owner for the System route's guard, and the fake answers the System status path with a minimal valid `SystemStatusResponse` fixture (empty cron, incidents and API versions, SLO windows with zero totals).
- The settings route chunk has a 40 KB budget (`settings-system` in `apps/web/.size-limit.js`). Run `pnpm --filter @kronaut/web size` after `pnpm check`; if the budget is exceeded, stop and report.
- `docs/guides/self-hosting.md` §4, bullet "Instance health page (optional)": add the network apps to what Settings → System shows. One sentence; no other doc change.
