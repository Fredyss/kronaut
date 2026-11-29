# ADR-0073: In-app setup guides for provider apps, registration stays in the CLI

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, admin UI
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Operations](../architecture/11-operations.md), [Self-hosting guide](../guides/self-hosting.md)
- **Amends:** [ADR-0036](0036-provider-manifest-contract.md) (adds the optional manifest fields `setupCaveats` and `auth.scopes`)

## Context

Before an owner can connect a channel, someone has to create a developer app on the network and register it with Kronaut. The steps live in `docs/guides/self-hosting.md` §5 and the Operations chapter, and registration runs through the owner CLI (`kronaut provider-app register …`), which keeps instance secrets out of the browser. An owner has to work out the callback URL, the scopes and the caveats (Meta App Review, X credits, Google test-mode tokens that expire after 7 days) from docs written for every host at once. The Phase 2 roadmap lists a "per-provider developer-app setup wizard with availability caveats".

## Decision

**The web app shows an instance admin a setup guide per provider. The guide explains and prefills; it never takes a secret. Registering an instance app stays CLI-only.**

- **Who:** an instance admin, the existing gate for instance-wide data: the user's email is listed in `KRONAUT_INSTANCE_ADMINS` and the user is owner or admin of the current workspace, under action `instance:read` (as `actors/system/routes.ts` does today). No new action, so the scope vocabulary (ADR-0027) is unchanged. A workspace owner who isn't an instance admin never sees instance-wide app state.
- **Variable empty:** Settings → System stays off, as today. A workspace owner or admin then sees one line under Settings instead: provider setup guides need `KRONAUT_INSTANCE_ADMINS`, with a link to the self-hosting guide. That line shows no app state.
- **Place:** Settings → System → Provider apps. It lists every registered provider with two separate fields: the instance app status (`active`, `misconfigured`, `disabled` or none) and whether a workspace may bring its own app (`workspaceApps`, ADR-0067). For X both can hold at once.
- **Guide per provider:** the console steps; the callback URL built from `KRONAUT_PUBLIC_URL` (`/v1/oauth/<provider>/callback`); the scopes Kronaut requests, from a new optional manifest field `auth.scopes`; the caveats; and the exact `docker compose run --rm -T cli kronaut provider-app register …` command. Copy buttons for the callback URL and the command. For a `workspaceApps` provider, a link to Settings → Own apps.
- **`auth.scopes`:** a non-empty, duplicate-free list of every OAuth scope the authorize request asks for, in request order. It is what the developer app must allow, so it is what the guide shows. The runtime builds its authorize request from it and never keeps a second literal list. A provider that treats only some scopes as required (YouTube's required set without `openid`) or retries with fewer (Threads without insights) derives those sets from `auth.scopes` by filtering. Grants that aren't scopes, such as Discord's bot `permissions` bitmask, stay out of the field and belong in that provider's guide steps.
- **Scopes conformance:** a provider that declares `auth.scopes` must build its authorize URL's `scope` from it; the provider kit tests that the two match. Instagram and X declare it in the first batch. When the second batch adds the other guides, every provider with `auth.kind` `oauth` declares it, and conformance then requires it for that kind.
- **Command shape per provider:** each provider's registration declares whether it takes `--client-id` and which stdin lines it reads, in order. The CLI's `register` command and its usage text read the same declaration, so the guide and the CLI can't disagree. Today that gives three shapes: Bluesky takes neither a client id nor stdin; `discord_bot` reads the client secret, then the bot token; every other provider reads one secret. The guide prints the client id as a placeholder and the secrets as environment variables piped to stdin, never as values.
- **Caveats are data:** a new optional manifest field `setupCaveats`, a list of kinds (`app_review`, `business_verification`, `paid_usage`, `test_mode_token_expiry`, `legal_entity`, `login_availability`) each with a `checked` date. `login_availability` warns that the network may not offer a login product to a new app (Instagram Login, see provider-facts). Each kind has one message in en, sk and cs. Conformance checks that every kind is known and that the date is ISO. The facts behind them stay in `docs/reference/provider-facts.md`; the manifest only names them.
- **Beside `availability.caveatKey` (ADR-0036):** that key stays and keeps its job, a caveat about using the provider shown when connecting a channel (Pinterest's trial access and manual pins). `setupCaveats` covers only what the owner meets while creating the developer app. A fact that matters in both places is a `setupCaveats` kind, and the `caveatKey` message says only what changes for the person connecting.
- **Text:** every step, label and caveat message goes through Paraglide in en, sk and cs. Steps name the network's console menus as the network spells them.
- **No live check:** the guide does not call the network or test the app. The first connect is the test; its `app_config` failure already marks the app misconfigured.
- **Read-only API:** one route behind the instance-admin gate returns the per-provider state, the command shape and the prefilled values. It returns neither secrets nor client ids, and no API key, MCP tool or agent can call it.
- **Rollout:** the page with Instagram and X first, then the other providers in a second batch on the same pattern.

## Options considered

- **Chosen:** guide only, CLI registration.
- Rejected: registering instance apps in the web UI. That puts instance-wide secrets in a browser form and needs step-up re-auth, CSRF and audit design for a one-time task. Revisit on its own ADR if owners ask for it.
- Rejected: links to the self-hosting guide only. The docs can't prefill the owner's host, and the caveats would go on drifting from the manifests.
- Rejected: a live "test the app" call. It needs egress to each network for a check the first connect already does.

## Consequences

- Owners get a host-specific, translated checklist; the CLI stays the one way in for instance secrets.
- Every new provider adds steps in three languages and its caveat kinds.
- Step text names third-party console menus and can go stale; the `checked` dates show how old a caveat is.
- Revisit when: owners ask to register apps in the UI, or a hosted mode needs workspace-level guides for more providers than X.
