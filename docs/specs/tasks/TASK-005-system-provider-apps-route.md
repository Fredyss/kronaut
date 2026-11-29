---
id: TASK-005
prd: PRD-003
title: Serve per-provider app state and guide data to instance admins
kind: logic
depends_on:
  - TASK-003
  - TASK-004
touches:
  - apps/server/src/actors/system/provider-app-routes.ts
  - apps/server/src/actors/system/provider-app-state.ts
  - apps/server/src/actors/system/provider-apps.db.test.ts
  - apps/server/src/actors/system/routes.ts
  - apps/server/src/api-routes.ts
  - packages/contract/openapi.json
  - packages/sdk/src/gen/**
interface:
  - module: apps/server/src/actors/system/provider-app-routes.ts
    change: add
    signature: "export const systemProviderAppsRoute = defineRoute({ id: 'system.provider_apps', method: 'GET', path: '/v1/workspaces/:workspaceId/system/provider-apps', auth: 'session', action: 'instance:read', params: z.object({ workspaceId: z.string() }), response: ProviderAppsSchema, tags: ['system'], … })"
  - module: apps/server/src/actors/system/provider-app-routes.ts
    change: add
    signature: "export interface ProviderAppRouteDeps { readonly providers: ProviderRegistry; readonly instanceAdmins: readonly string[]; readonly publicBaseUrl: string }"
  - module: apps/server/src/actors/system/provider-app-routes.ts
    change: add
    signature: "export function systemProviderAppRoutes(deps: ProviderAppRouteDeps): BoundRoute[]"
  - module: apps/server/src/actors/system/provider-app-state.ts
    change: add
    signature: "export type InstanceAppStatus = 'active' | 'misconfigured' | 'disabled' | 'none';"
  - module: apps/server/src/actors/system/provider-app-state.ts
    change: add
    signature: "export function instanceAppStatuses(trx: TenantDb): Promise<ReadonlyMap<string, InstanceAppStatus>>"
  - module: packages/sdk/src/gen/sdk.gen.ts
    change: add
    signature: "export const systemProviderApps (generated; response type SystemProviderAppsResponse = { providers: Array<{ provider: string; instanceApp: 'active' | 'misconfigured' | 'disabled' | 'none'; workspaceApps: boolean; callbackUrl: string; scopes: Array<string> | null; setupCaveats: Array<{ kind: 'app_review' | 'business_verification' | 'paid_usage' | 'test_mode_token_expiry' | 'legal_entity'; checked: string }>; command: string }> })"
acceptance:
  - 'GET /v1/workspaces/:workspaceId/system/provider-apps answers 200 for an owner listed in KRONAUT_INSTANCE_ADMINS, 403 for an owner or admin not listed (same message as system.status), 403 for an editor, 401 for an API key holding every grantable scope, and 401 without a session.'
  - 'With a registry of the real instagram, x_com, bluesky, discord_bot and mastodon manifests plus the fake provider, and publicBaseUrl "https://kronaut.example.test", providers lists exactly bluesky, discord_bot, instagram, x_com in that order; x_com has workspaceApps true and the others false; instagram has callbackUrl "https://kronaut.example.test/v1/oauth/instagram/callback", the four manifest scopes in order, setupCaveats [{kind: "app_review", checked: "2026-10-23"}, {kind: "business_verification", checked: "2026-10-23"}] and command registerCommandLine("instagram"); bluesky has scopes null and setupCaveats []; publicBaseUrl "https://kronaut.example.test/sub/" gives the same callbackUrl; a registry of only mastodon and the fake provider gives providers [].'
  - 'instanceApp is "none" without rows; "disabled" with only a disabled instance row; "misconfigured" with a misconfigured and a disabled one; "active" once an active instance row exists; an active workspace app of the current workspace and an active per-server row (instance_host "mastodon.example") change nothing.'
  - 'With an instance app seeded with client id "CANARY_CLIENT_ID_1" and a sealed secret "CANARY_SECRET_1", the response text contains neither value, no property named clientId, and no provider_apps id; the request changes no provider_apps row (updated_at and status unchanged) and makes no outbound HTTP call.'
  - The route is mounted in api-routes.ts, packages/contract/openapi.json and packages/sdk/src/gen are regenerated with `pnpm gen:api` (a second run leaves no diff), apps/server/src/base/http/public-routes.json is unchanged, the system.status response is unchanged, and `pnpm check` and `pnpm test:db` pass.
if_unsure:
  - Copy the gate from systemStatusRoutes in actors/system/routes.ts - authorize('instance:read'), requireSession, readUser, isInstanceAdmin, else HttpError('forbidden', NOT_INSTANCE_ADMIN); sharing that check through a small function in actors/system is allowed and keeps both routes' results unchanged.
  - List a provider only if registrationShape(id) is defined; sort by provider id.
  - Build callbackUrl as `new URL(`/v1/oauth/${provider}/callback`, publicBaseUrl).toString()`, the same expression as redirectUri in access/channels/deps.ts; do not import that file.
  - Read provider_apps through ctx.tenant with a filter on workspace_id IS NULL and instance_host = '' and select only provider and status, as incidentStatus in status.ts does for its join.
  - Response schema for setupCaveats uses z.enum(SETUP_CAVEAT_KINDS) and z.iso.date(); instanceApp uses z.enum of the four statuses.
  - The route description says it is instance-wide, for a session whose email is in KRONAUT_INSTANCE_ADMINS and who is owner or admin, never an API key, and that it never returns a client id or secret.
  - Build the test instance with createTestInstance and createProviderRegistry over the real manifests and runtimes, with an HttpClient stub that fails the test when called; start from the helpers system.db.test.ts uses.
  - If a new line in tools/lint/feature-imports.json seems needed, stop and report; every import here is a base folder or already listed.
out_of_scope:
  - Changing any file outside touches.
  - Returning a client id, secret, row id, review_state, incidents or workspace-app rows.
  - Any write, network call or "test the app" behaviour.
  - Adding an action, scope, MCP tool or public route.
  - Web code (TASK-006, TASK-008).
dependencies_allowed: false
registry_entries:
  - file: apps/server/src/api-routes.ts
    entry: "...systemProviderAppRoutes({ providers, instanceAdmins: http.instanceAdmins ?? [], publicBaseUrl: http.publicBaseUrl })"
    change: add
    reason: Mounts the new system.provider_apps route beside systemStatusRoutes
  - file: packages/contract/openapi.json
    entry: "GET /v1/workspaces/{workspaceId}/system/provider-apps (operationId system.provider_apps)"
    change: add
    reason: Generated contract for the new route (pnpm gen:api)
  - file: packages/sdk/src/gen/sdk.gen.ts
    entry: systemProviderApps and its generated types in types.gen.ts
    change: add
    reason: Generated client the web card calls (pnpm gen:api)
---

# TASK-005: Serve per-provider app state and guide data to instance admins

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), sections Normal path, Interfaces and Permissions and security. ADR-0073 asks for one read-only route behind the instance-admin gate that returns the per-provider state, the command shape and the prefilled values, and never a secret or client id. It uses the manifest fields from TASK-003 and the shapes from TASK-004. TASK-006 and TASK-008 render it.

## Behaviour

- Gate exactly as `system.status`; API keys never reach it (session-only route; `instance:read` is never grantable: `packages/core/src/actions.ts` line 39, `packages/db/schema/v1.sql` lines 329–332).
- One entry per registry provider with a registration shape, sorted by id; instance-scoped providers have no shape and are left out.
- `instanceApp`: precedence `active` > `misconfigured` > `disabled` > `none` over instance rows only (`workspace_id IS NULL`, `instance_host = ''`).
- `workspaceApps`: `manifest.workspaceApps === true`.
- `scopes`: `manifest.auth.scopes` as an array, or `null`. `setupCaveats`: the manifest list, or `[]`. `command`: `registerCommandLine(provider)`.

## Notes

- `actors/system` has 7 source files; this adds two. `routes.ts` is 97 lines.
- `api-routes.ts` already passes `instanceAdmins: http.instanceAdmins ?? []` to `systemStatusRoutes`; `http.publicBaseUrl` is passed to the channel routes in the same file.
- `ctx.tenant` runs as the app role; RLS on `provider_apps` shows instance rows and the current tenant's rows (ADR-0067), so the filter is what keeps workspace rows out.
- The workspace-apps DB test (`access/channels/workspace-apps/workspace-apps.db.test.ts`) shows how to seed a workspace app; the CLI DB test (`actors/cli/provider-apps.db.test.ts`) shows how to seed an instance app with a sealed secret.
- This task changes no high-risk path; `pnpm test:db` runs on the host (Docker).
