# ADR-0082: Each provider declares how it connects and how its app is registered

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Providers, API
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Frontend](../architecture/08-frontend.md)
- **Extends:** [ADR-0036](0036-provider-manifest-contract.md) (adds the manifest fields `auth.connect`, `auth.loginHint` and `registration`)
- **Fits:** [ADR-0067](0067-workspace-provider-apps.md) (workspace apps), [ADR-0073](0073-provider-setup-guides.md) (command shape per provider), [ADR-0075](0075-telegram-workspace-bot.md) (Telegram's chat connect)

## Context

Two facts about a provider were derived in several places instead of declared once:

- **How a channel is added.** Every provider but Telegram signs in by redirect; Telegram names a chat through the workspace's bot. The server worked this out from the credential kind (`oauth`, `page_token`, `bot_token`) combined with whether the runtime has `identifyBot` and `connectChat`, in connect start, the connect callback, the chat route, the providers list and the workspace-app routes. The web kept its own `chat`, `instance` and `loginHint` flags per provider.
- **How the provider's app is registered.** A server table held each CLI provider's client id label, pattern and stdin lines, Bluesky was a literal next to it, and the workspace-app route description named x_com and telegram by hand.

Each new provider had to be added to all of these places, and nothing checked that they agreed.

## Decision

**The manifest declares both facts. The server and the CLI read them and derive neither; the web reads them from the API.**

- **`auth.connect: 'redirect' | 'chat'`.** `redirect` is the OAuth sign-in in the browser; `chat` is a chat named through the workspace's own bot (ADR-0075). The redirect options `instanceScoped`, `connectPicker` and a new `loginHint: true` (the connect start takes an optional handle; Bluesky) exist only on the `redirect` variant of a discriminated type, so a chat provider with one of them does not compile.
- **Conformance** checks that every `chat` provider's runtime has `identifyBot` and `connectChat` and that no `redirect` provider's runtime has them, and that a `chat` provider sets none of the redirect options.
- **`registration`** is one of:
  - `{kind: 'client_secret', clientIdLabel, clientIdPattern, stdin}`: registered with `kronaut provider-app register`, a client id and one or two stdin lines, each naming its secret and the environment variable the guide pipes in (Discord bot: the client secret, then the bot token);
  - `{kind: 'bot_token'}`: the workspace registers a bot token under Own apps (Telegram);
  - `{kind: 'on_demand'}`: the server registers an app per instance at connect start (Mastodon, ADR-0051);
  - `{kind: 'metadata_url', document}`: the client id is the URL of the public client metadata document the server serves (Bluesky).
  
  The manifest holds pure data: names of environment variables, never their values, and no server import. Conformance fails a manifest without a known registration kind, and a `workspaceApps` provider whose registration is neither `client_secret` nor `bot_token`.
- **Server.** Connect start and the callback accept only `redirect` providers. The workspace-app routes take a client secret only for a `redirect` provider and a bot token only for a `chat` one, and their description lists the providers from the manifests. The CLI's `register` command, its usage text and the setup guide's command read `registration`.
- **Chat route.** `POST /v1/workspaces/:workspaceId/channels/connect/:provider` accepts any provider whose `connect` is `chat`; any other provider gets the same `404` as before. Its route id is `channels.connect_chat`. For Telegram the URL, request, responses and error codes are unchanged.
- **Providers list.** `GET /v1/workspaces/:workspaceId/channels/providers` lists the same providers as before and adds `connect`, `instance` and `loginHint` to each entry. The web reads `instance` and `loginHint` from it instead of keeping its own copy.

## Options considered

- **Chosen:** declared fields on the manifest, read everywhere.
- Rejected: keep deriving the path from the credential kind and the runtime. Discord's bot uses `bot_token` and connects by redirect, so the kind alone can't tell, and the runtime check spreads to every caller.
- Rejected: one flat `auth` with `connect` and the options side by side. An invalid mix would compile and only conformance would catch it.
- Rejected: the registration table in the server. It must change with every provider and can drift from the manifest it describes.

## Consequences

- A new provider declares its connect path and registration in `manifest.ts`; conformance tells it when the runtime disagrees.
- The chat route serves the next chat provider without a new route.
- The providers list returns only networks this workspace can connect now. A screen about a network that isn't ready yet can't learn its connect path from it: Own apps before a bot exists, a tile marked "not set up" with its Own apps link, and reconnecting a Telegram channel while the bot is missing. So the web keeps its own `chat` flag for Telegram until an API returns the path for every registered network.
- Revisit when: a provider needs a third connect path, or a registration that none of the four kinds describes.
