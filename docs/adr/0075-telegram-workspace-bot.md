# ADR-0075: Telegram posts through the workspace's own bot

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Providers, security
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Data model](../architecture/04-data-model.md), [Security](../architecture/06-security.md), [Provider facts](../reference/provider-facts.md)
- **Extends:** [ADR-0061](0061-instance-bot-token.md) (bot token as an app secret), [ADR-0062](0062-kronaut-picker-for-providers-without-one.md) (credentials without secrets), [ADR-0067](0067-workspace-provider-apps.md) (workspace apps)

## Context

Telegram channels are posted to by a bot that a channel admin has made an administrator with the `can_post_messages` right (provider-facts, Telegram). Telegram has no OAuth for this: nothing proves which channels a person controls. Kronaut is told only a channel's `@username` or numeric id.

- **A shared instance bot is unsafe.** If one Kronaut bot served every workspace, anyone who knows a channel's username could connect it in their own workspace and post there, as soon as any other workspace had made the bot an admin of that channel. Closing that hole needs a proof step: a one-time `t.me/<bot>?start=<code>` link, a public webhook route for Telegram's updates, and a check that the linked Telegram user is an admin of the channel. That's a new public attack surface for one provider.
- **A workspace's own bot needs no proof.** Whoever holds a bot's token controls it. If that bot is an admin of a channel, a channel admin put it there, and posting there is what they asked for.
- **Every channel needs an app row.** `social_accounts.provider_app_id` is `NOT NULL`; publish, refresh and verify load the app through it.

## Decision

**Each workspace registers its own Telegram bot as a workspace app (ADR-0067). The bot token is the app's bot-token secret (ADR-0061). Channels are added by username or id and checked with the Bot API.**

- **Manifest:** provider id `telegram`, `auth.kind: 'bot_token'`, `refresh: 'none'`, `workspaceApps: true`, `verify.mode: 'none'`, `capabilities.analytics: false`, `egressHosts: ['api.telegram.org']`. There's no instance app: connect start never falls back to one, and `provider-app register telegram` doesn't exist.
- **Register the bot** (owner or admin, `provider_apps:manage`, session only, as ADR-0067): the person pastes the bot token. Kronaut checks its shape (`<digits>:<token>`), calls `getMe`, and stores a workspace app with `client_id` = the bot's numeric id, no client secret, and the token sealed in the bot-token columns. The AAD uses the app id, the workspace id (as ADR-0067) and ADR-0061's provider label `bot_telegram`, so a token can't be opened in another workspace or as a client secret. The bot's `@username` is shown next to the app.
  - `UNIQUE (provider, instance_host, client_id)` already makes one bot belong to one workspace.
  - A workspace has at most one live Telegram bot, the same rule as every workspace app. Replacing the token keeps the app row if `getMe` returns the same bot id and refuses a different bot (`bot_changed`): its channels' admin rights belong to the old bot.
  - **Grants:** today `kronaut_app` may update only the client-secret columns of a workspace app (migration 0039). A new migration grants it `UPDATE` on `bot_token_ciphertext`, `bot_token_nonce`, `bot_token_wrapped_dek` and `bot_token_kek_version`; the existing `workspace_app_update` RLS policy keeps that to the tenant's own rows.
- **Add a channel** (`channels:connect`, session only; API keys, MCP tools and agents can't): a new route `POST /v1/workspaces/:workspaceId/channels/connect/telegram` takes `{chat}`, a `@username` or a numeric id, with an idempotency key (ADR-0040). With the workspace's bot it calls:
  1. `getChat(chat)`: the chat must exist and have `type: 'channel'`, else `422` `chat_not_found` or `not_a_channel`.
  2. `getChatMember(chat, bot id)`: the bot must be an administrator with `can_post_messages`, else `422` `bot_not_admin`.
  3. It saves the channel through the same `persistConnection` path as an OAuth connect: `providerAccountId` = the chat's numeric id as a string, `displayName` its title, `handle` `@username` when it has one. Reconnecting the same chat updates its card.
  - No workspace bot, or a disabled or misconfigured one: `422` `app_config`, pointing to Settings → Own apps.
- **Credential:** only `{chatId, botId}`, no secret (as ADR-0062). The token stays on the app row, so rotating it touches one row.
- **Token hygiene:** the token sits in the request URL path (`/bot<token>/<method>`). Providers build that URL; egress errors, `ProviderError`s, logs and audit rows never carry it. Provider tests assert it, and the secret-canary test covers the new paths.
- **Publishing:** text goes through `sendMessage` with `entities` built from the ProseMirror JSON (never `parse_mode`). A lost answer can't be checked, because a bot can't read channel history, so an ambiguous send ends `unconfirmed` and is never auto-retried. A post gets a URL `https://t.me/<username>/<message_id>` only when the channel has a username.
- **Errors:** 401 or 404 (a bad, revoked or deleted token; 404 is observed, not documented) is `app_config` `bot_token_invalid` on the workspace app, since one token serves all its channels. 403, or 400 "chat not found", is `auth_revoked` for that channel (the bot was removed or lost its right). 429 is `rate_limited` with `retry_after`.
- **Disconnect:** deletes the channel only; Telegram has no revoke. The page says to remove the bot from the channel in Telegram. Disabling the workspace app stops every channel it serves.

## Options considered

- **Chosen:** the decision above.
- Rejected: one instance bot for all workspaces. Without a proof step it lets one workspace post into another's channel; the proof step needs a public webhook route and update handling for one provider.
- Rejected: the bot token in each channel's credential. The channel would still need an app row, the same token would be copied into every channel, and rotating it would rewrite them all (the reason ADR-0061 put the Discord bot token on the app).
- Rejected: groups and supergroups in the first version. Their rights and limits differ (20 messages a minute, `migrate_to_chat_id`), and channels are what people schedule for.

## Consequences

- Telegram works the same self-hosted and hosted: no app review and no instance setup. Posts appear under the customer's own bot name and avatar.
- Each workspace creates a bot in @BotFather, makes it an admin of each channel, and an owner or admin registers its token once.
- One bot per workspace. A workspace that wants a second bot for another brand can't have one yet.
- Workspace-app registration gains a token-only shape (no client id or secret typed), and channel connect gains a form route next to the OAuth redirect.
- No analytics: the Bot API has no view counts for channel posts.
- Revisit when: Telegram offers a channel-grant flow that proves who controls a channel, a workspace needs more than one bot, or group posting is asked for.
