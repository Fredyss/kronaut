# PRD-003: In-app setup guides for provider apps (batch 1: Instagram and X)

Status: done (merged in #172)
Owner: Frederik Schlentc
Date: 2026-11-29

Source of truth: [ADR-0073](../adr/0073-provider-setup-guides.md) (Accepted; amends [ADR-0036](../adr/0036-provider-manifest-contract.md) with `setupCaveats` and `auth.scopes`, PR #165); workspace apps per [ADR-0067](../adr/0067-workspace-provider-apps.md).

## Goal

Before anyone can connect a channel, the instance admin has to create a developer app on the network and register it with the owner CLI. Today they piece the callback URL, the scopes, the caveats and the exact command together from docs written for every host at once. After this change, an instance admin opens Settings → System and finds a "Network apps" section: every network that takes an instance app, whether this server has one (`active`, `misconfigured`, `disabled` or none), whether a workspace may bring its own, and for Instagram and X a translated guide with the console steps, the callback URL of *this* server, the scopes Kronaut asks for, the caveats with the date they were checked, and the exact register command with copy buttons. Registration stays in the CLI; the guide never takes or shows a secret or a client id. A workspace owner or admin on a server with no instance admins configured sees one hint line pointing to the self-hosting guide instead.

## Scope

**In:**

- Manifest contract: optional `setupCaveats` with six kinds and optional `auth.scopes` (both ADR-0073), with conformance checks. Instagram and X declare both.
- One registration-shape declaration per CLI-registrable provider in `apps/server/src/base/providers/registration.ts`, read by `kronaut provider-app register`, by its usage text and by the new route. CLI output stays byte-identical.
- `GET /v1/workspaces/:workspaceId/system/provider-apps` (`system.provider_apps`), behind the instance-admin gate.
- `GET /v1/me` gains `instanceAdminsConfigured`, and the Settings layout shows the hint line.
- The "Network apps" card on Settings → System with both fields per provider and the Own apps link.
- Guides for Instagram and X: steps, callback URL, scopes, caveats, command, copy buttons. All text in en, sk and cs.
- Doc updates: `docs/architecture/03-provider-contract.md` (the two manifest fields) and one sentence in `docs/guides/self-hosting.md` §4.

**Out (non-goals):**

- Guide text (steps) and `setupCaveats`/`auth.scopes` values for the other eight providers (Bluesky, Discord, Discord bot, Facebook, LinkedIn, Pinterest, Threads, YouTube). That is the next PRD. Their registration shapes are in scope, because the CLI reads the declaration for every provider.
- Registering, replacing or disabling an instance app from the web or the API. Registration stays CLI-only.
- Any call to a network, a "test the app" button, or reading the app's review state.
- Mastodon or any `auth.instanceScoped` provider: its apps are registered per server on demand (ADR-0051), so it has no instance app to set up and is not listed.
- Changing `availability.caveatKey`, the workspace-apps page (Settings → Own apps) or its routes.
- Moving or changing `CopyLink` on the post page.
- A new action, scope or grant change. No MCP tool.
- A new settings route or page (it would need a new `.size-limit.js` budget, a protected path).

## Behaviour

### Normal path

- **Who sees the card:** exactly who sees Settings → System today: the user's email is in `KRONAUT_INSTANCE_ADMINS` and the user is owner or admin of the current workspace (`canReadSystem`). The route enforces the same gate itself: `ctx.authorize('instance:read', …)`, then `isInstanceAdmin(instanceAdmins, user.email)`, else `403 forbidden` with the System route's message.
- **Listed providers:** every provider in the server's registry that has a registration shape, sorted by provider id. With today's registry: `bluesky`, `discord`, `discord_bot`, `facebook`, `instagram`, `linkedin`, `pinterest`, `threads`, `x_com`, `youtube`.
- **Instance app status** per provider, from `provider_apps` rows with `workspace_id IS NULL` and `instance_host = ''` only: `active` if any such row is active, else `misconfigured` if any is misconfigured, else `disabled` if any is disabled, else `none`. Workspace rows (ADR-0067) and per-server rows (`instance_host <> ''`) never count.
- **Workspace apps:** `workspaceApps` is the manifest flag (`true` only for `x_com` today). It is a separate field: X can show "Server app active" and "Workspaces can register their own app" at once. A provider with the flag links to `/settings/workspace-apps` (Settings → Own apps).
- **Guide data** (every listed provider, from the route): `callbackUrl` = `new URL('/v1/oauth/<provider>/callback', KRONAUT_PUBLIC_URL)`; `scopes` = `manifest.auth.scopes` or `null`; `setupCaveats` = `manifest.setupCaveats` or `[]`; `command` = the register command built from the provider's shape.
- **Guide panel:** shown only for providers the web has steps for, which in this batch is `instagram` and `x_com`. Other providers show only their row.
- **Command shapes** (the declaration, one per provider):

| Provider | `--client-id` label | stdin lines, in order (secret kind, env var) |
| --- | --- | --- |
| bluesky | none | none |
| discord | `discord client id` | client_secret `DISCORD_CLIENT_SECRET` |
| discord_bot | `discord client id` | client_secret `DISCORD_CLIENT_SECRET`, bot_token `DISCORD_BOT_TOKEN` |
| facebook | `meta app id` | app_secret `META_APP_SECRET` |
| instagram | `instagram app id` | app_secret `INSTAGRAM_APP_SECRET` |
| linkedin | `linkedin client id` | client_secret `LINKEDIN_CLIENT_SECRET` |
| pinterest | `pinterest app id` | client_secret `PINTEREST_APP_SECRET` |
| threads | `threads app id` | app_secret `THREADS_APP_SECRET` |
| x_com | `x oauth 2.0 client id` | client_secret `X_CLIENT_SECRET` |
| youtube | `google client id` | client_secret `GOOGLE_CLIENT_SECRET` |

  The labels and the usage notes are today's `cli.ts` usage; the env var names are today's `docs/guides/self-hosting.md` §5 commands.
- **Command text:**
  - one stdin line: `printf '%s' "$INSTAGRAM_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register instagram --client-id <instagram app id>`
  - two lines: `printf '%s\n%s\n' "$DISCORD_CLIENT_SECRET" "$DISCORD_BOT_TOKEN" | docker compose run --rm -T cli kronaut provider-app register discord_bot --client-id <discord client id>`
  - no stdin and no client id: `docker compose run --rm cli kronaut provider-app register bluesky`
  - X: `printf '%s' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register x_com --client-id <x oauth 2.0 client id>`
- **CLI:** `kronaut provider-app register <provider>` takes `--client-id` exactly when the shape has a label, and reads exactly the shape's stdin lines. Usage text, error messages, exit codes and stored rows are byte-identical to today for every invocation, including today's quirks (an invalid or missing client id still says `--client-id <x_com app id> is required`, built from the provider id, not the label).
- **Hint line:** when `GET /v1/me` says `instanceAdminsConfigured: false` and the user is owner or admin of the current workspace, the Settings navigation column shows one line under the section list: "Network app setup guides need your email in KRONAUT_INSTANCE_ADMINS." followed by the link "Self-hosting guide". It shows no app state and makes no extra request. The System entry stays hidden, as today.
- **Copy:** each guide has two copy buttons, for the callback URL and for the command. A click writes the exact shown text to the clipboard and shows the toast "Copied.".

### Edge cases

| Case | Expected result |
| --- | --- |
| No instance app rows for a provider | `instanceApp: 'none'`, badge "No server app" |
| Several instance rows (a disabled one and an active one) | `active` wins, then `misconfigured`, then `disabled` |
| The current workspace has its own active X app, no instance app | X shows "No server app" and the Own apps link; workspace rows never count |
| A per-server (Mastodon) app row exists | Ignored; Mastodon is not listed |
| Registry has no registrable provider | `providers: []`; the card says "No network on this server needs an app." |
| `KRONAUT_PUBLIC_URL` with a trailing slash or a path | `callbackUrl` resolves like the connect flow's `redirectUri`: `https://host/v1/oauth/<id>/callback` |
| Provider without `auth.scopes` or `setupCaveats` | `scopes: null`, `setupCaveats: []` |
| `KRONAUT_INSTANCE_ADMINS` empty, user is owner/admin | Hint line, no System entry, no provider-apps request |
| `KRONAUT_INSTANCE_ADMINS` set, user listed but only editor | No System entry, no hint line |
| `KRONAUT_INSTANCE_ADMINS` set, owner not listed | No System entry, no hint line, route answers 403 |
| `/v1/me` answer without `instanceAdminsConfigured` (older server) | No hint line |
| Duplicate or unknown caveat kind, non-ISO `checked` | Conformance fails (`pnpm check` red) |
| Unauthorised: editor, contributor, viewer, client | Route 403 (`authorize`) |
| Unauthorised: API key with any scopes | Route 401 (session-only); `instance:read` is never grantable |
| Unauthorised: no session | 401 |
| Concurrent CLI registration while the page is open | The page shows the state of its last read; it refetches on the next visit (no polling) |
| Clipboard missing or `writeText` rejects | Toast "Couldn't copy." (destructive), nothing thrown |
| The provider-apps request fails | The card shows the generic error; the other System cards still render |

### Errors

| Failure | What the user sees | What the system does |
| --- | --- | --- |
| Not an instance admin | The page is not reachable (redirect to Settings → Account, as today) | Route answers `403 forbidden` |
| Route fails (5xx, network) | "Something went wrong. Try again." (`m.error_generic`) in the Network apps card only | Nothing else |
| Clipboard fails | Toast "Couldn't copy." | Nothing else |
| CLI misuse | Exactly today's messages and exit codes | Exactly today's behaviour |

## Data

- No migration, no table change. The route only reads `provider_apps.provider` and `provider_apps.status` for instance rows, through `ctx.tenant` (RLS shows instance rows and the current tenant's rows; the query filters to `workspace_id IS NULL AND instance_host = ''`).
- The route never selects `client_id`, any secret column, `review_state` or ids.
- Manifest data: `ProviderManifest.setupCaveats?: readonly SetupCaveat[]` and `ProviderManifest.auth.scopes?: readonly string[]`.
  - `instagram`: `setupCaveats` `[{kind: 'login_availability', checked: '2026-10-23'}, {kind: 'app_review', checked: '2026-10-23'}, {kind: 'business_verification', checked: '2026-10-23'}]` — `docs/reference/provider-facts.md` line 7 (section re-verified 2026-10-23), lines 8–9 (Setup status: "the migration guide says newly created apps can't set up Instagram Login") and line 61 ("needs Standard Access only, with no App Review" for own accounts; "Going Live needs a business that has completed Business Verification"). `auth.scopes`: `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments`, `instagram_business_manage_insights` (today's `SCOPES` in `instagram/oauth.ts`, order kept), as the named const `INSTAGRAM_SCOPES` in `manifest.ts`.
  - `x_com`: `setupCaveats` `[{kind: 'paid_usage', checked: '2026-11-23'}]` — provider-facts line 498 (verified 2026-11-23) and line 499 (pay per use from the app's credit balance). `auth.scopes`: `tweet.read`, `tweet.write`, `users.read`, `media.write`, `offline.access` (today's `SCOPES` in `x-com/oauth.ts`, order kept), as the named const `X_SCOPES` in `manifest.ts`.
  - Each scope list exists once: the manifest holds the literal and the runtime reads it from there, so the authorize URLs stay byte-identical.

## Interfaces

- `packages/core/src/setup-caveats.ts` (new, exported from `@kronaut/core`; `provider-contract.ts` would pass 300 lines otherwise):
  - `export const SETUP_CAVEAT_KINDS = ['app_review', 'business_verification', 'paid_usage', 'test_mode_token_expiry', 'legal_entity', 'login_availability'] as const;`
  - `export type SetupCaveatKind = (typeof SETUP_CAVEAT_KINDS)[number];`
  - `export interface SetupCaveat { readonly kind: SetupCaveatKind; readonly checked: string }`
- `packages/core/src/provider-contract.ts`: `ProviderManifest` gains `readonly setupCaveats?: readonly SetupCaveat[];` and `auth.scopes?: readonly string[]`.
- Conformance (`packages/providers/src/_kit/conformance.ts`, signature unchanged) appends, after today's problems, for each caveat in manifest order: `setup caveat <kind>: unknown kind`, `setup caveat <kind>: checked <checked> is not an ISO date` (must be `YYYY-MM-DD` and a real calendar day), `setup caveat <kind>: listed twice` (second and later occurrences); then `auth scopes must be non-empty and unique` when `auth.scopes` is empty, holds an entry equal to `''` or repeats one (nothing else is checked). A provider that declares `auth.scopes` builds its connectStart authorize URL `scope` from it, and the registry test checks that the URL's `scope` equals `auth.scopes` in order (ADR-0073).
- `apps/server/src/base/providers/registration.ts` (base folder `providers`):
  - `export type StdinSecret = 'app_secret' | 'client_secret' | 'bot_token';`
  - `export interface StdinLine { readonly secret: StdinSecret; readonly env: string }`
  - `export type StdinShape = readonly [] | readonly [StdinLine & { readonly secret: 'app_secret' }] | readonly [StdinLine & { readonly secret: 'client_secret' }] | readonly [StdinLine & { readonly secret: 'client_secret' }, StdinLine & { readonly secret: 'bot_token' }];`
  - `export interface RegistrationShape { readonly clientIdLabel: string | null; readonly stdin: StdinShape }` (the usage builder and the stdin parser switch on `StdinShape` with a `never` check)
  - `export function registrationShape(provider: string): RegistrationShape | undefined`
  - `export function registrableProviders(): readonly string[]` (sorted by id)
  - `export function registerCommandLine(provider: string): string | null`
- `GET /v1/workspaces/:workspaceId/system/provider-apps`, route id `system.provider_apps`, `auth: 'session'`, `action: 'instance:read'`, tag `system`. Response:

  ```ts
  {
    providers: Array<{
      provider: string;
      instanceApp: 'active' | 'misconfigured' | 'disabled' | 'none';
      workspaceApps: boolean;
      callbackUrl: string;
      scopes: string[] | null;
      setupCaveats: Array<{ kind: SetupCaveatKind; checked: string /* ISO date */ }>;
      command: string;
    }>;
  }
  ```

  No `clientId`, secret, app id or row id anywhere in it. Not public (no `public-routes.json` change), no MCP tool.
- `GET /v1/me` adds `instanceAdminsConfigured: boolean` (true when `KRONAUT_INSTANCE_ADMINS` lists at least one email). `instanceAdmin` is unchanged.
- SDK (regenerated with `pnpm gen:api`): `systemProviderApps`, `SystemProviderAppsResponse`; `AuthMeResponse.instanceAdminsConfigured`.
- CLI: `kronaut provider-app register …` and `kronaut` usage unchanged byte for byte.

## UI

All copy goes through Paraglide in the `settings` route group (`packages/i18n/messages/settings/{en,sk,cs}.json`). English below is exact; Slovak and Czech are written fresh by the builder following `packages/i18n/messages/glossary.md` (formal address, "sieť"/"síť" for network), never machine-copied, and the owner eye-checks them before merge.

**Hint line (Settings layout, nav column, under the section list):**

| Key | en |
| --- | --- |
| `settings_provider_guides_hint` | Network app setup guides need your email in KRONAUT_INSTANCE_ADMINS. |
| `settings_provider_guides_hint_link` | Self-hosting guide |

The link goes to `https://github.com/Fredyss/kronaut/blob/main/docs/guides/self-hosting.md#4-start`, opens in a new tab, `rel="noreferrer"`.

**Network apps card (Settings → System, after the API versions card):** a `SettingsCard` titled "Network apps", one `StatusRow` per provider (title = `providerUi(provider).name()`), with the instance-app badge and, for a `workspaceApps` provider, the line and link.

| Key | en | Tone |
| --- | --- | --- |
| `system_provider_apps_title` | Network apps | |
| `system_provider_apps_empty` | No network on this server needs an app. | |
| `system_provider_app_active` | Server app active | ok |
| `system_provider_app_misconfigured` | Server app misconfigured | bad |
| `system_provider_app_disabled` | Server app disabled | warn |
| `system_provider_app_none` | No server app | neutral |
| `system_provider_app_workspace_apps` | Workspaces can register their own app. | |
| `system_provider_app_own_apps` | Open Own apps | |

States: loading shows `m.loading()`; error shows `m.error_generic()` with `role="alert"`; empty shows `system_provider_apps_empty`.

**Guide panel (under the Instagram and X rows, always expanded):**

| Key | en |
| --- | --- |
| `system_guide_steps_title` | Set up the app |
| `system_guide_instagram_step_1` | In Meta for Developers, create an app of the Business type and add the Instagram use case with "API setup with Instagram login". |
| `system_guide_instagram_step_2` | Give the use case the permissions listed below. |
| `system_guide_instagram_step_3` | In the business login settings, add the callback URL below as a redirect URI. It must match exactly. |
| `system_guide_instagram_step_4` | In the same settings, set the deauthorize callback URL to {origin}/v1/meta/instagram/deauthorize and the data deletion request URL to {origin}/v1/meta/instagram/deletion. |
| `system_guide_instagram_step_5` | Add a public Instagram professional account as an Instagram Tester. |
| `system_guide_instagram_step_6` | Copy the Instagram app ID and Instagram app secret, not the Meta ones, and run the command below on the server. |
| `system_guide_x_com_step_1` | In the X developer console, create an app and set up OAuth 2.0 user authentication with the type "Web App, Automated App or Bot". |
| `system_guide_x_com_step_2` | Add the callback URL below and give the app read and write permissions. |
| `system_guide_x_com_step_3` | Copy the OAuth 2.0 Client ID and Client Secret, not the API key and secret, and run the command below on the server. |
| `system_guide_callback` | Callback URL |
| `system_guide_scopes` | Permissions Kronaut asks for |
| `system_guide_caveats` | Before you start |
| `system_guide_caveat_checked` | Checked {date} |
| `system_guide_caveat_app_review` | Only accounts you own or manage can connect until the network approves the app in its App Review. |
| `system_guide_caveat_business_verification` | To take the app live, the network asks for a business that has passed its Business Verification. |
| `system_guide_caveat_paid_usage` | The network bills the app's developer account for API use. Add credit there before you publish. |
| `system_guide_caveat_test_mode_token_expiry` | While the app is in test mode, the network ends sign-ins after a few days and every channel has to reconnect. |
| `system_guide_caveat_legal_entity` | The network gives API access only to a registered company or other legal entity. |
| `system_guide_caveat_login_availability` | The network may not offer its login product to a newly created app. Check that your app's setup still offers it before you go on. |
| `system_guide_command` | Register the app on the server |
| `system_guide_command_hint` | Run it in the folder with compose.yaml, with the secret in the environment variable the command names. The command never contains the secret. |
| `system_guide_copy_callback` | Copy callback URL |
| `system_guide_copy_command` | Copy command |
| `system_guide_copied` | Copied. |
| `system_guide_copy_failed` | Couldn't copy. |

- `{origin}` is `new URL(callbackUrl).origin`. `{date}` is the `checked` date through `useDateFormat` (never a hand-built format).
- Steps are an ordered list; scopes a list of `<code>` items in the route's order; caveats a list, each message followed by "Checked {date}"; the callback URL and the command are `<code>` blocks, each with its copy button (a `button`, accessible name as in the table).
- The Instagram/X step source names console menus as the repo's docs do (`docs/architecture/11-operations.md` lines 40–45, `docs/guides/self-hosting.md` X section); the builder does not invent other menu names.

## Permissions and security

- Route: session only, `instance:read`, owner/admin of the workspace (`authorize`), then the instance-admin email check, exactly as `system.status` (`apps/server/src/actors/system/routes.ts`). No new action, so ADR-0027's vocabulary is unchanged.
- API keys, MCP tools and agents can't call it: the route is `auth: 'session'`, so a grant gets 401 before `authorize`; `instance:read` is in `NEVER_GRANTABLE_ACTIONS` (`packages/core/src/actions.ts` line 39) and absent from the `ck_access_grants_scopes` allowlist (`packages/db/schema/v1.sql` lines 329–332), so no grant can hold it; MCP tools are a fixed list (`docs/architecture/06-security.md`, MCP tools) that this PRD doesn't extend.
- The response holds no secret and no client id (the client id is a placeholder in the command; secrets are `"$ENV_VAR"` references). A canary test proves it.
- No input crosses a trust boundary besides the path's workspace id (`pathId`). The route writes nothing and calls no network.
- `instanceAdminsConfigured` reveals one boolean about server configuration to signed-in users; it is session-only like the rest of `/v1/me`.
- The hint line links to a fixed public URL; no user data goes into it.

## Limits

None beyond the existing ones. The route reads at most one small query over `provider_apps` per request; no pagination. The System route chunk keeps its existing `.size-limit.js` budget (`settings-system`, 40 KB).

## Rollout

No flag. Ship order: the manifest fields (TASK-003), the registration shapes (TASK-004) and the `/v1/me` field with the hint line (TASK-007) in any order; then the route (TASK-005, after TASK-007 too, since both regenerate the OpenAPI file and the SDK); then the card (TASK-006); then the guides (TASK-008). Each step leaves `pnpm check` green. Existing CLI scripts and docs keep working unchanged. Batch 2 adds steps, scopes and caveats for the other providers on the same pattern.

## Testing

- Conformance unit tests for every new problem string; the registry test pins which providers declare `setupCaveats` and `auth.scopes` and their values, and that each declaring provider's authorize URL `scope` equals `auth.scopes` in order.
- Existing Instagram and X runtime tests pass unchanged (authorize URL scope parameters byte-identical).
- CLI: a usage test compares `kronaut nope` stderr in en and sk with today's text byte for byte; error-path tests for each shape; existing `provider-apps.db.test.ts` and `cli.db.test.ts` unchanged and green.
- Route DB test (`pnpm test:db`): gate (listed owner 200, unlisted owner/admin 403, editor 403, API key 401), the status precedence, workspace rows ignored, per-provider values, canary.
- `/v1/me` DB test for `instanceAdminsConfigured`.
- Web RTL tests: the hint line's conditions; the card's rows, badges, link, loading/error/empty; the guides' steps, scopes, caveats, callback, command and copy (success and failure).
- `pnpm check` (host: plus `pnpm test:db`) passes after every task. Most important: the gate tests, the canary and the byte-identical CLI tests.

## Technology

None. No new dependency.

## Defaults for the unforeseen

- Follow the reference feature (Saved texts) for layering, and the existing System page (`apps/web/src/lists/system/`, `apps/server/src/actors/system/`) for the gate, query and card patterns.
- Choose the stricter access rule. Never widen what an API key, MCP tool or agent can reach.
- Prefer the smaller change: no new feature import, no new base folder, no new dependency, no new route file or page.
- Keep every existing result unchanged (CLI output, routes, the System status response, the Own apps page).
- If a change needs a protected path (`.size-limit.js`, `tools/lint/*.ts`, a migration) or a new line in `tools/lint/feature-imports.json`, stop and report.

## Decisions

| Decision | Reason |
| --- | --- |
| This PRD is batch 1: the framework plus Instagram and X guides; the other 8 providers' guide text is a later PRD | ADR-0073 Rollout; keeps the change reviewable (owner's choice) |
| All 10 CLI-registrable providers get a registration shape now, including Bluesky (none) and `discord_bot` (two lines) | The CLI and its usage read the one declaration for every provider (ADR-0073 "Command shape per provider") |
| The guide never takes or returns a secret or a client id; registration stays CLI-only; no live network check | ADR-0073 Decision and Options: secrets stay out of the browser; the first connect already tests the app (owner's choice) |
| Gate = existing instance-admin gate (`instance:read` + `KRONAUT_INSTANCE_ADMINS` + owner/admin); no new action | ADR-0073 "Who"; scope vocabulary unchanged (owner's choice) |
| API keys, MCP and agents can't call the route | Session-only route; `instance:read` never grantable (`actions.ts:39`, `v1.sql:329–332`) (owner's choice) |
| Empty `KRONAUT_INSTANCE_ADMINS`: owners/admins see one hint line linking to the self-hosting guide, no app state | ADR-0073 "Variable empty" (owner's choice) |
| Place: Settings → System, per provider two fields (instance app status, `workspaceApps`), X can show both, link to Own apps | ADR-0073 "Place" (owner's choice) |
| Guide content: steps (en/sk/cs, sk and cs written fresh, owner eye-check), callback from `KRONAUT_PUBLIC_URL`, scopes from the manifest, caveats, command with placeholder and env vars, copy buttons | ADR-0073 "Guide per provider" and "Text" (owner's choice) |
| One shape declaration read by the CLI register command, its usage and the route; CLI byte-identical | ADR-0073 "Command shape"; behaviour-preserving refactor rule in `13-code-structure.md` (owner's choice) |
| `setupCaveats` with six kinds (`app_review`, `business_verification`, `paid_usage`, `test_mode_token_expiry`, `legal_entity`, `login_availability`) and ISO `checked`; conformance checks kinds and dates; one message per kind; `availability.caveatKey` unchanged | ADR-0073 "Caveats are data" and "Beside caveatKey" (owner's choice) |
| Instagram caveats `login_availability` + `app_review` + `business_verification` (2026-10-23), X `paid_usage` (2026-11-23) | provider-facts lines 7–9, 61 (Instagram) and 498–499 (X) |
| `login_availability` is a sixth kind, and Instagram's comes first | The docs say a new app may not be offered Instagram Login (provider-facts lines 8–9); it blocks every later step, so it leads the list (owner's answer; ADR-0073 PR #165) |
| Scopes come from a new optional `auth.scopes`, holding the one literal list (a named const in `manifest.ts`) that the runtime reads | ADR-0073 now lists `auth.scopes` in Amends (PR #165); one list can't drift (owner accepted) |
| `SETUP_CAVEAT_KINDS` and its types live in `packages/core/src/setup-caveats.ts` | `provider-contract.ts` has 293 non-blank lines; the 300-line limit would break |
| Conformance also refuses a caveat kind listed twice, an empty scope list, and a scope that is `''` or repeated; a declaring provider's authorize URL scope must equal `auth.scopes` | ADR-0073 pins this shape (PR #165); a duplicate would show twice in the guide |
| The page is a card on the existing System page, titled "Network apps", not a new route | A new route needs a `.size-limit.js` budget (protected path); "network" is the glossary's user-facing word (owner approved) |
| Status precedence `active` > `misconfigured` > `disabled` > `none`, instance rows only (`workspace_id IS NULL`, `instance_host = ''`) | Matches `selectAppId` in `access/channels/connect.ts`; workspace apps are shown on Own apps, not here (ADR-0067) |
| Instance-scoped providers (Mastodon) are not listed | ADR-0051 registers their apps on demand; there is nothing to set up |
| The route returns guide data for every listed provider; the web shows a guide only where it has steps (Instagram, X) | Batch 2 then only adds steps and manifest values; the route proves every shape renders |
| `scopes` is `null` when the manifest declares none | An empty list would wrongly say Kronaut asks for nothing |
| `-T` and the `printf` prefix only when the shape has stdin lines; `printf '%s'` for one, `printf '%s\n%s\n'` for two | Matches `docs/guides/self-hosting.md` §5 |
| Env var names per stdin line are part of the declaration (Pinterest reads a client secret from `PINTEREST_APP_SECRET`) | They differ from the secret kinds; taken verbatim from self-hosting §5 |
| `/v1/me` gains `instanceAdminsConfigured` | The web can't tell "variable empty" from "not listed" otherwise; the hint must show only in the first case |
| Hint line sits in the Settings nav column, under the sections | "One line under Settings"; it is visible on every settings page an owner opens |
| The hint links to the public repo's self-hosting guide §4 | The app serves no docs; §4 explains `KRONAUT_INSTANCE_ADMINS` |
| Instagram steps include the deauthorize and data-deletion URLs, built from the callback URL's origin | `11-operations.md` line 43 lists them as part of Instagram setup (ADR-0057) |
| The guide panel is always expanded under its row | No toggle state; simplest to read and test |
| The guide has its own copy button in `lists/system/provider-apps/`; `CopyLink` on the post page stays | Different label and toasts; moving `CopyLink` is a separate refactor with behaviour risk |
| The Network apps query is independent of the System status query | One failing doesn't hide the other |

## Open questions

None.
