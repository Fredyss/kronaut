# ADR-0073: In-app setup guides for provider apps, registration stays in the CLI

- **Status:** Proposed
- **Date:** 2026-11-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, admin UI
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Operations](../architecture/11-operations.md), [Self-hosting guide](../guides/self-hosting.md)

## Context

Before an owner can connect a channel, someone has to create a developer app on the network and register it with Kronaut. The steps live in `docs/guides/self-hosting.md` §5 and the Operations chapter, and registration runs through the owner CLI (`kronaut provider-app register …`), which keeps instance secrets out of the browser. An owner has to work out the callback URL, the scopes and the caveats (Meta App Review, X credits, Google test-mode tokens that expire after 7 days) from docs written for every host at once. The Phase 2 roadmap lists a "per-provider developer-app setup wizard with availability caveats".

## Decision

**The web app shows the instance owner a setup guide per provider. The guide explains and prefills; it never takes a secret. Registering an instance app stays CLI-only.**

- **Place:** Settings → System → Provider apps. Only the instance owner sees it. It lists every registered provider with its state: instance app registered (active or misconfigured), not registered, or "a workspace can bring its own app" when the manifest sets `workspaceApps` (ADR-0067).
- **Guide per provider:** the console steps; the callback URL built from `KRONAUT_PUBLIC_URL` (`/v1/oauth/<provider>/callback`); the scopes Kronaut requests, from the manifest; the caveats; and the exact `docker compose run --rm -T cli kronaut provider-app register …` command, with the client id left as a placeholder and the secret read from stdin. Copy buttons for the callback URL and the command. For a `workspaceApps` provider, a link to Settings → Own apps.
- **Caveats are data:** a new optional manifest field `setupCaveats`, a list of kinds (`app_review`, `business_verification`, `paid_usage`, `test_mode_token_expiry`, `legal_entity`) each with a `checked` date. Each kind has one message in en, sk and cs. Conformance checks that every kind is known and that the date is ISO. The facts behind them stay in `docs/reference/provider-facts.md`; the manifest only names them.
- **Text:** every step, label and caveat message goes through Paraglide in en, sk and cs. Steps name the network's console menus as the network spells them.
- **No live check:** the guide does not call the network or test the app. The first connect is the test; its `app_config` failure already marks the app misconfigured.
- **Read-only API:** one owner-only route returns the per-provider state and the prefilled values. It returns neither secrets nor client ids, and no API key, MCP tool or agent can call it.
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
