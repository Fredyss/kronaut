---
id: TASK-007
prd: PRD-003
title: Hint owners to set KRONAUT_INSTANCE_ADMINS when it is empty
kind: logic
depends_on: []
touches:
  - apps/server/src/identity/auth/routes.ts
  - apps/server/src/identity/auth/auth.db.test.ts
  - apps/web/src/pages/settings/settings-layout.tsx
  - apps/web/src/pages/settings/settings-layout.test.tsx
  - packages/contract/openapi.json
  - packages/sdk/src/gen/**
  - packages/i18n/messages/settings/en.json
  - packages/i18n/messages/settings/sk.json
  - packages/i18n/messages/settings/cs.json
  - packages/i18n/src/paraglide-settings/**
interface:
  - module: apps/server/src/identity/auth/routes.ts
    change: modify
    signature: "meRoute response gains `instanceAdminsConfigured: z.boolean()` next to `instanceAdmin: z.boolean()`"
  - module: packages/sdk/src/gen/types.gen.ts
    change: modify
    signature: "AuthMeResponse gains `instanceAdminsConfigured: boolean` (generated)"
acceptance:
  - 'GET /v1/me returns instanceAdminsConfigured false when the server''s instanceAdmins is empty or undefined and true when it lists at least one email, for every signed-in user whether listed or not, instanceAdmin keeps today''s isInstanceAdmin result (true only for [EMAIL]), and the rest of the body is unchanged (auth.db.test.ts).'
  - 'With /v1/me answering instanceAdminsConfigured false and role owner (and again with role admin), every /settings page shows, under the settings navigation, exactly one paragraph "Network app setup guides need your email in KRONAUT_INSTANCE_ADMINS." with a link "Self-hosting guide" to https://github.com/Fredyss/kronaut/blob/main/docs/guides/self-hosting.md#4-start that has target _blank and rel noreferrer; the System entry stays hidden and no request goes to a /system path.'
  - 'No hint shows for roles editor, contributor, viewer or client with instanceAdminsConfigured false, for an owner with instanceAdminsConfigured true and instanceAdmin false, for an instance admin, or when /v1/me omits the field.'
  - packages/contract/openapi.json and packages/sdk/src/gen are regenerated with `pnpm gen:api` (a second run leaves no diff), apps/server/src/base/http/public-routes.json is unchanged, and existing web tests whose /v1/me fixtures lack the field pass unchanged.
  - The keys settings_provider_guides_hint and settings_provider_guides_hint_link exist in the settings en, sk and cs catalogs with the PRD-003 English strings, and `pnpm check` and `pnpm test:db` pass.
if_unsure:
  - Compute the flag as (deps.instanceAdmins ?? []).length > 0 in bindMe; isInstanceAdmin stays as it is.
  - Use the same owner-or-admin check the layout already uses (isManager on the first workspace's role) and treat a missing field as configured (no hint).
  - The hint is a `<p className="text-muted-foreground text-xs">` placed right after `</nav>` inside the column div, using the settings catalog through i18n/settings.ts as the layout already does; the link is styled like the link in apps/web/src/records/channels/add-channel.tsx, with target="_blank" and rel="noreferrer".
  - If SettingsLayout nears the 60-line function limit, pull the hint into a small component in the same file.
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-settings. If the recompile changes anything outside packages/i18n/src/paraglide-settings, revert that part and report it.
  - Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address); say in the PR that the owner should eye-check them. Keep KRONAUT_INSTANCE_ADMINS verbatim in every language.
  - Mount the app in tests as apps/web/src/pages/settings/settings.test.tsx does, with a fake fetch that records every request path; the web test loops over /settings/account, /settings/approvals, /settings/tags, /settings/api-keys and /settings/system for the "every /settings page" check.
  - 'In auth.db.test.ts, build three extra apps from `{ ...deps, instanceAdmins }` with [], [EMAIL] and [''other@example.test''], sharing deps.keys so one session works on all of them; the existing toEqual of the /v1/me body gains `instanceAdminsConfigured: false`.'
  - If a new line in tools/lint/feature-imports.json seems needed, stop and report.
  - 'The <a> sits inside the <p>, after the sentence and one space.'
  - 'The test finds the paragraph with a starts-with text matcher, then the link with within() on it.'
  - 'The instance-admin fixture is instanceAdmin true, instanceAdminsConfigured true and role owner.'
  - 'The hint condition reads only instanceAdminsConfigured === false and the role; it never reads instanceAdmin.'
  - 'In auth.db.test.ts, move deps to a module-level let and build the three extra apps in a new describe, reusing the base login cookie.'
  - '"No request goes to a /system path" means no recorded pathname contains ''/system''.'
out_of_scope:
  - Changing any file outside touches.
  - Changing isInstanceAdmin, the System route guard, canReadSystem or the System nav entry.
  - Showing any provider or app state in the hint.
  - Changing any other /v1/me field.
dependencies_allowed: false
registry_entries:
  - file: packages/contract/openapi.json
    entry: auth.me response property instanceAdminsConfigured (boolean, required)
    change: add
    reason: Generated contract for the new /v1/me field (pnpm gen:api)
  - file: packages/sdk/src/gen/types.gen.ts
    entry: AuthMeResponse.instanceAdminsConfigured
    change: add
    reason: Generated type the settings layout reads (pnpm gen:api)
  - file: packages/i18n/messages/settings/en.json
    entry: settings_provider_guides_hint, settings_provider_guides_hint_link
    change: add
    reason: Copy of the hint line (PRD-003 UI); the same keys go into sk.json and cs.json
---

# TASK-007: Hint owners to set KRONAUT_INSTANCE_ADMINS when it is empty

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), sections Normal path (Hint line) and UI. ADR-0073: while `KRONAUT_INSTANCE_ADMINS` is empty, Settings → System stays off, and a workspace owner or admin sees one line under Settings instead, pointing to the self-hosting guide, with no app state. The web can't tell "empty" from "not listed" today, so `/v1/me` gains `instanceAdminsConfigured`. Independent of the other tasks in code; it shares the OpenAPI, SDK and settings catalog files with TASK-005, TASK-006 and TASK-008, so the runner orders them.

## Behaviour

- `instanceAdminsConfigured` is true exactly when the server's instance-admin list has at least one entry.
- The hint shows when the field is `false` and the user is owner or admin of the current workspace; otherwise nothing changes in the layout.
- The hint is static text plus one link; it makes no request.

## Notes

- **High risk:** `apps/server/src/identity/**` is in `risk.high_paths`, so this task gets the full check set and a security review.
- `meRoute` and `bindMe` are in `apps/server/src/identity/auth/routes.ts` (193 lines); `AuthDeps` already carries `instanceAdmins`.
- `auth.db.test.ts` is 331 lines (limit 500) and already asserts the `/v1/me` body with `instanceAdmin: false` (line 95); add the new cases there, with the extra apps described in if_unsure.
- `settings-layout.tsx` is 112 lines and builds the section list; the System entry depends on `canReadSystem(me)`.
- `/v1/me` is session-only (`auth: 'session'`), so API keys can't read the flag.
