# PRD-004: In-app setup guides for the other eight networks (batch 2)

Status: done (merged in #178)
Owner: Frederik Schlentc
Date: 2026-11-30

Source of truth: [ADR-0073](../adr/0073-provider-setup-guides.md) (guides, `auth.scopes`, `setupCaveats`), [ADR-0074](../adr/0074-trial-access-setup-caveat.md) (the `trial_access` kind), [PRD-003](PRD-003-provider-setup-guides.md) (batch 1: the route, the Network apps card, the Instagram and X guides). Facts and console labels: `docs/reference/provider-facts.md`, section "Network app setup" (checked 2026-11-30), and the Pinterest "App registration" (P9) and "Access tiers" (P2) bullets.

## Goal

PRD-003 built the Network apps card on Settings → System and gave Instagram and X a guide. The other eight networks show only their row, so a server admin still pieces their setup together from the self-hosting guide. After this change every network with a server app has a guide in the same card: console steps that use only labels the official docs confirm, the callback URL of this server, the scopes Kronaut asks for, the caveats with the date they were checked, and the register command with copy buttons. Every OAuth provider declares the scopes it asks for, and conformance requires it, as ADR-0073 planned for this batch.

## Scope

**In:**

- `auth.scopes` declared by every provider that asks for scopes: bluesky, discord, discord_bot, facebook, linkedin, mastodon, pinterest, threads, youtube (instagram and x_com already do). Conformance then requires `auth.scopes` for every manifest with `auth.kind: 'oauth'` (ADR-0073 "Scopes conformance").
- The caveat kind `trial_access` (ADR-0074) in core, conformance, the route's response type and the web's caveat messages.
- `setupCaveats` for facebook, threads, youtube and pinterest.
- Guides (steps in en, sk and cs) for bluesky, discord, discord_bot, facebook, linkedin, pinterest, threads and youtube.
- `docs/architecture/03-provider-contract.md`: the two manifest bullets updated to the new state.

**Out (non-goals):**

- Shrinking `docs/guides/self-hosting.md` §5 and the Operations chapter to point at the in-app guide. That doc change follows after this PRD merges, so the docs never point at guides that don't exist yet.
- The Facebook connector issues tracked apart from the guides (`pages_read_user_content`, `config_id` vs `scope` for Facebook Login for Business). The Facebook guide describes today's connector; the owner's live test settles them.
- Pinterest's `availability.caveatKey` message (nothing renders it; ADR-0074).
- Mastodon guide: it has no server app (ADR-0051) and is not listed. It only gains `auth.scopes`, because its `auth.kind` is `oauth`.
- Any change to the route's gate, the card, the copy buttons, the CLI or the registration shapes.
- Any new route, page, action, scope, grant or MCP tool.

## Behaviour

### Normal path

- **Scopes:** each provider's `auth.scopes` is the exact list its consent request asks for today, in request order; the runtime reads it from the manifest and keeps no second literal (ADR-0073). Narrower sets (YouTube's required scopes without `openid`, Threads without insights) stay derived by filtering. Discord bot's `permissions` bitmask is not a scope and stays out.

| Provider | `auth.kind` | `auth.scopes` (in request order) | Named const |
| --- | --- | --- | --- |
| bluesky | oauth | `atproto`, `transition:generic` | `BLUESKY_SCOPES` |
| discord | oauth | `webhook.incoming`, `guilds` | `DISCORD_SCOPES` |
| discord_bot | bot_token | `bot` | `DISCORD_BOT_SCOPES` |
| facebook | page_token | `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `pages_manage_engagement`, `read_insights` | `FACEBOOK_SCOPES` |
| linkedin | oauth | `openid`, `profile`, `w_member_social` | `LINKEDIN_SCOPES` |
| mastodon | oauth | `read:accounts`, `read:statuses`, `write:statuses`, `write:media` | `MASTODON_SCOPES` |
| pinterest | oauth | `boards:read`, `boards:write`, `pins:read`, `pins:write`, `user_accounts:read` | `PINTEREST_SCOPES` |
| threads | oauth | `threads_basic`, `threads_content_publish`, `threads_manage_replies`, `threads_manage_insights` | `THREADS_SCOPES` |
| youtube | oauth | `openid`, `https://www.googleapis.com/auth/youtube.upload`, `https://www.googleapis.com/auth/youtube.readonly` | `YOUTUBE_SCOPES` |

  Each list equals today's runtime constant (`bluesky/oauth.ts` `SCOPE`, `discord/connect.ts` `SCOPES`, `discord-bot/connect.ts` `scope: 'bot'`, `facebook/oauth.ts`, `linkedin/oauth.ts`, `mastodon/api.ts`, `pinterest/oauth.ts`, `threads/oauth.ts`, `youtube/oauth.ts` `SCOPES`), so every consent request and every Mastodon app registration stays byte-identical.
- **Setup caveats** (dates are the provider-facts check dates):

| Provider | `setupCaveats`, in order | Source |
| --- | --- | --- |
| facebook | `app_review` 2026-11-30, `business_verification` 2026-11-30 | provider-facts "Network app setup", Facebook Page |
| threads | `app_review` 2026-11-30 | same section, Threads (Business Verification isn't mentioned for Threads) |
| youtube | `test_mode_token_expiry` 2026-11-30, `app_review` 2026-11-30 | same section, YouTube |
| pinterest | `trial_access` 2026-11-30 | P2, P9; ADR-0074 |
| bluesky, discord, discord_bot, linkedin | none | same section: "No setup caveat applies" |

- **Guides:** the card shows a guide under every row whose provider has steps, which after this PRD is all ten listed providers. Content and order are PRD-003's: steps, callback URL with copy button, scopes, caveats, command with hint and copy button.
- **Bluesky** has no developer app and no redirect to register (the authorization server reads Kronaut's client metadata), so its guide shows its one step, the scopes and the command, and **no callback URL block**.
- Discord and Discord bot are two guides; the bot can use the same Discord application, and its callback URL is a different one, so both redirects go on that application.

### Edge cases

| Case | Expected result |
| --- | --- |
| A manifest with `auth.kind: 'oauth'` without `auth.scopes` | Conformance fails: `auth scopes must be declared` (`pnpm check` red) |
| A `page_token` or `bot_token` manifest without `auth.scopes` | Allowed (ADR-0073 requires it for `oauth` only); facebook and discord_bot declare it anyway |
| A caveat kind `trial_access` | Accepted by conformance, returned by the route, shown with its message |
| Bluesky's scopes are sent in the pushed authorization request body, not the authorize URL | The scope check reads them where the provider sends them |
| A provider the web has no steps for (none after this PRD; a future one) | Row only, no guide, as today |
| Instagram and X guides | Unchanged |

### Errors

None new. The route, the card and the copy buttons keep PRD-003's errors.

## Data

- No migration. Manifest data only, as listed above.
- `SETUP_CAVEAT_KINDS` gains `trial_access` as its seventh, last entry; the route's zod enum and the OpenAPI/SDK types follow from it.

## Interfaces

- `packages/core/src/setup-caveats.ts`: `SETUP_CAVEAT_KINDS = ['app_review', 'business_verification', 'paid_usage', 'test_mode_token_expiry', 'legal_entity', 'login_availability', 'trial_access'] as const`.
- Each provider's `manifest.ts` exports its named scopes const (table above) and sets `auth.scopes` to it; its runtime imports it from there.
- Conformance (`packages/providers/src/_kit/conformance.ts`, signature unchanged): for `auth.kind === 'oauth'` and `auth.scopes === undefined`, the problem `auth scopes must be declared`, in the slot where today's scope problem goes.
- SDK regenerated with `pnpm gen:api`: the caveat `kind` union gains `'trial_access'`.
- `apps/web/src/lists/system/provider-apps/steps.ts`: `guideSteps` keeps its signature and returns steps for every provider in the tables below, backed by a map from provider id to one small step function per provider (TASK-010), so the file stays within Biome's function limits; new `export function guideShowsCallback(provider: string): boolean` (false only for `bluesky`).
- `packages/providers/src/pinterest/endpoints.ts` (new): `API_BASE`, moved out of `pinterest/oauth.ts` (which re-exports it), so `oauth.ts` can read `PINTEREST_SCOPES` from `manifest.ts` without an import cycle.

## UI

All copy goes through Paraglide in the `system` route group (`packages/i18n/messages/system/{en,sk,cs}.json`). English is exact. Slovak and Czech are written fresh following `packages/i18n/messages/glossary.md`, network program and console names stay in English as the networks spell them, and the owner eye-checks them before merge. `{origin}` is `new URL(callbackUrl).origin`, as for Instagram.

**Caveat message:**

| Key | en |
| --- | --- |
| `system_guide_caveat_trial_access` | The network reviews the app before it gives you its ID and secret. After approval the app starts with trial access, and posts it creates are visible only to you until the network upgrades the app. |

**Steps:**

| Key | en |
| --- | --- |
| `system_guide_bluesky_step_1` | Bluesky needs no developer app: the network reads Kronaut's client description from this server. KRONAUT_PUBLIC_URL must be a public HTTPS address with no port number. Run the command below on the server. |
| `system_guide_discord_step_1` | In the Discord Developer Portal, select "Create App", name the application and select Create. |
| `system_guide_discord_step_2` | Under OAuth2, add the callback URL below to Redirects. |
| `system_guide_discord_step_3` | Copy the Client ID and Client Secret from OAuth2 and run the command below on the server. |
| `system_guide_discord_bot_step_1` | Use the same application as the Discord channel, or create one in the Discord Developer Portal with "Create App". |
| `system_guide_discord_bot_step_2` | Under OAuth2, add the callback URL below to Redirects. It differs from the Discord channel's callback URL, so an application used for both has both. |
| `system_guide_discord_bot_step_3` | Under Bot, select "Reset Token" and copy the token. In the bot's settings, require the OAuth2 code grant. Kronaut asks for the bot's channel permissions itself when someone adds it. |
| `system_guide_discord_bot_step_4` | Copy the Client ID and Client Secret from OAuth2 and run the command below on the server, with the token in DISCORD_BOT_TOKEN. |
| `system_guide_facebook_step_1` | In Meta for Developers, create an app with the use case "Manage everything on your Page". |
| `system_guide_facebook_step_2` | In the Dashboard, open "Customize the Manage everything on your Page use case" and add each permission listed below. |
| `system_guide_facebook_step_3` | Under Facebook Login for Business, open Settings and add the callback URL below as a redirect URI. It must match exactly. |
| `system_guide_facebook_step_4` | In the app's basic settings, set the Data Deletion Request URL to {origin}/v1/meta/facebook/deletion. Meta asks for it before you can publish the app. |
| `system_guide_facebook_step_5` | Where the app's login settings offer a deauthorize callback URL, set it to {origin}/v1/meta/facebook/deauthorize. |
| `system_guide_facebook_step_6` | Copy the app ID and app secret of this Meta app and run the command below on the server. |
| `system_guide_threads_step_1` | In Meta for Developers, create an app with the Threads use case. |
| `system_guide_threads_step_2` | Under Use cases, open the Threads API use case and add each permission listed below. |
| `system_guide_threads_step_3` | In the use case's Settings, add the callback URL below under "Client OAuth Settings". It must match exactly. |
| `system_guide_threads_step_4` | In the same settings, set the "Deauthorize callback URL" to {origin}/v1/meta/threads/deauthorize and the "Data Deletion Requests URL" to {origin}/v1/meta/threads/deletion. |
| `system_guide_threads_step_5` | Under "Add or Remove Threads Test Users", add each Threads account as a Threads Tester. The account accepts the invite in Threads under Account Settings, Website permissions. |
| `system_guide_threads_step_6` | Copy the Threads app ID and Threads app secret, not the Meta or Instagram ones, and run the command below on the server. |
| `system_guide_linkedin_step_1` | LinkedIn asks for a LinkedIn Page when you create the app. If you have none, create one first. Kronaut still posts to members' personal profiles. |
| `system_guide_linkedin_step_2` | Create the app at linkedin.com/developers/apps/new and choose your Page. |
| `system_guide_linkedin_step_3` | Under Products, add "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn". |
| `system_guide_linkedin_step_4` | Under Auth, add the callback URL below as a redirect URL. |
| `system_guide_linkedin_step_5` | Copy the Client ID and Client Secret from Auth and run the command below on the server. |
| `system_guide_pinterest_step_1` | Sign in to developers.pinterest.com with a business account that has a verified email, and accept the Developer Terms under My apps. |
| `system_guide_pinterest_step_2` | Select "Connect app" and send the request form. Pinterest reviews it and answers by email; the app ID and secret exist only after approval. |
| `system_guide_pinterest_step_3` | After approval, under My apps, select Manage, then Configure, and add the callback URL below as a redirect URI. |
| `system_guide_pinterest_step_4` | Copy the app ID and app secret and run the command below on the server. |
| `system_guide_pinterest_step_5` | To make Pins visible to everyone, request Standard access with Upgrade under My apps. Pinterest asks for a screen recording of the connect flow. |
| `system_guide_youtube_step_1` | In Google Cloud, create a project and enable the YouTube Data API v3. |
| `system_guide_youtube_step_2` | Under Google Auth platform, open Branding and select Get Started. Fill in the app information, choose External as the audience, add your contact information and select Create. |
| `system_guide_youtube_step_3` | Under Data Access, select "Add or Remove Scopes" and add each permission listed below. |
| `system_guide_youtube_step_4` | Under Clients, select Create Client, choose Web application, add the callback URL below as an authorized redirect URI and select Create. |
| `system_guide_youtube_step_5` | Under Audience, select Publish app. While the app is in testing, sign-ins expire after 7 days. |
| `system_guide_youtube_step_6` | Copy the client ID and client secret of that client and run the command below on the server. |

## Permissions and security

- Unchanged from PRD-003: session-only route, `instance:read`, instance-admin email check; no secret or client id in any response; no API key, MCP tool or agent can call it.
- No new input. The new strings are static copy; `{origin}` comes from the route's callback URL, as for Instagram.

## Limits

- The guide text lives in the `system` catalog (8 KB gzipped per language), split from `settings` before this PRD so the settings catalog keeps its 11 KB budget.
- The System route chunk keeps its 40 KB budget.

## Rollout

No flag. A chain: TASK-009 (scopes, caveats, `trial_access`), then TASK-010, TASK-011 and TASK-012, each depending on the one before, because all three add to `steps.ts`, `steps.test.ts` and the `system` catalogs. Each leaves `pnpm check` green. Afterwards, a separate docs PR shrinks self-hosting §5 and the Operations setup bullets to the CLI bootstrap and env vars, pointing at the in-app guide.

## Testing

- Conformance unit test for `auth scopes must be declared` (oauth without scopes) and for a `page_token`/`bot_token` manifest without scopes passing; `trial_access` accepted.
- The registry test pins every provider's `auth.scopes` and `setupCaveats` (tables above) and checks, for every declaring provider, that the scopes its consent request asks for equal `auth.scopes` in order.
- Existing provider runtime tests pass unchanged (consent URLs and Mastodon app registration byte-identical).
- Web RTL tests per guide task: each new guide's steps in order, `{origin}` substitution, caveat messages, Bluesky without the callback block; the Instagram and X guide tests unchanged and green.
- `pnpm check` (host: plus `pnpm test:db`), then `pnpm --filter @kronaut/web build` and `pnpm --filter @kronaut/web size`, after every task.

## Technology

None. No new dependency.

## Defaults for the unforeseen

- Follow PRD-003 and its tasks (TASK-003 for manifests, TASK-008 for guides) for every pattern.
- Quote a console label only if provider-facts quotes it; otherwise describe the action without a label. Never invent a menu name.
- Keep every existing result unchanged: consent URLs, the CLI, the route for Instagram and X, the card.
- If a change needs a protected path (`.size-limit.js`, `tools/lint/*.ts`, a migration) or a new line in `tools/lint/feature-imports.json`, stop and report.

## Decisions

| Decision | Reason |
| --- | --- |
| One PRD for all eight guides, four tasks: manifests first, then Meta (facebook, threads), then discord, discord_bot, bluesky, then linkedin, pinterest, youtube | Owner's choice (grill 2026-11-30); grouping by console family keeps each review focused |
| Every manifest change (scopes, caveats, `trial_access`) is in TASK-009, not in the guide tasks | The registry test and the web caveat map would otherwise be touched by every task; one task keeps the guide tasks web-only |
| Conformance requires `auth.scopes` for `auth.kind: 'oauth'` only; facebook and discord_bot declare it without being required | ADR-0073 "Scopes conformance": "conformance then requires it for that kind" |
| Mastodon declares `auth.scopes` but gets no guide | Its kind is `oauth`; it has no server app (ADR-0051) |
| `discord_bot` declares `['bot']`; the permissions bitmask stays out | ADR-0073: grants that aren't scopes belong in the guide steps (owner accepted) |
| Bluesky: one step, scopes and command, no callback URL block | No console and no redirect to register (provider-facts Bluesky); a callback copy button would mislead (owner's choice: "one line + command + HTTPS-without-port note") |
| Discord and Discord bot get two full guides | They are two providers with two callback URLs (owner's choice) |
| Facebook is in this PRD; its connector issues are tracked apart | Owner: the connector is unaffected by the guide; the live test settles them |
| LinkedIn's Page requirement is a step, not a caveat | Confirmed in help a548360; it is something the owner does, not a limit (owner's choice) |
| Pinterest's Trial facts are the `trial_access` caveat; the Upgrade request is also a step | ADR-0074; the step names where to ask, the caveat says why |
| Caveats: facebook `app_review` + `business_verification`, threads `app_review`, youtube `test_mode_token_expiry` + `app_review`, pinterest `trial_access`, others none | provider-facts "Network app setup" (checked 2026-11-30) |
| Steps quote only labels provider-facts quotes; unconfirmed ones are described | Owner's choice: steps use only confirmed console labels |
| Guide strings go in the `system` catalog | The settings catalog would reach ~10.3 of 11 KB gzipped (measured 2026-11-30); split out before this PRD, as integrations was |
| New guide tests go in new test files; existing tests change only where a new guide makes an assertion wrong (`steps.test.ts` null list, the row-and-guide test in `guide.test.tsx`, `CAVEAT_TEXT`, the core kinds test, the route DB test's Bluesky case) | `guide.test.tsx` is at 317 lines; the gap check showed these assertions pin the batch-1 state |
| Pinterest's `API_BASE` moves to `pinterest/endpoints.ts` | `manifest.ts` → `boards.ts` → `oauth.ts` → `manifest.ts` would be an import cycle (found in the gap check) |
| `steps.ts` switches to a provider map in TASK-010 | Ten providers in one switch would pass the 60-line function limit |

## Open questions

None.
