# ADR-0079: Four credential kinds

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Providers & product
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Data model](../architecture/04-data-model.md)
- **Extends:** [ADR-0036](0036-provider-manifest-contract.md) (the manifest's `auth` block)

## Context

ADR-0036 defines the manifest's `auth` block but not the list of `auth.kind` values. The list lives in code, and its meanings are spread over the ADRs that first used each kind. A provider author needs one place that says which kind to pick and what the credential then holds. This ADR records what exists; it changes no code.

## Decision

**A provider's `auth.kind` is one of four values. It is the `kind` of every `account_credentials` row for that provider.**

- **Where:** the `CredentialKind` union in [`packages/core/src/provider-contract.ts`](../../packages/core/src/provider-contract.ts) and the `account_credentials.kind` CHECK in [`v1.sql`](../../packages/db/schema/v1.sql). Both list `oauth | page_token | app_password | bot_token`. A new kind changes both, through a migration.
- **`oauth`:** the account's own OAuth tokens, refreshed as the manifest's `auth.refresh` says. Used by Bluesky, Instagram, Threads, Mastodon, LinkedIn, YouTube, X, Pinterest and Discord (webhook). Connect flow: [ADR-0049](0049-oauth-channel-connect-flow.md), then [ADR-0053](0053-multi-account-channel-connect.md).
- **`page_token`:** a per-Page token that `connectFinish` derives from a person's login. The person's intermediate token is never stored. Used by Facebook Pages ([ADR-0053](0053-multi-account-channel-connect.md)).
- **`bot_token`:** the account credential holds ids only and no secret. The bot token is a secret of the provider app ([ADR-0061](0061-instance-bot-token.md)).
  - Discord bot: an instance app; the credential is `{guildId, channelId, botUserId}` ([ADR-0061](0061-instance-bot-token.md), [ADR-0062](0062-kronaut-picker-for-providers-without-one.md)).
  - Telegram: a workspace app; the credential is `{chatId, botId}` ([ADR-0075](0075-telegram-workspace-bot.md)).
- **`app_password`:** reserved in the v1 schema ([ADR-0041](0041-phase-0-ships-the-full-v1-schema.md)). No provider uses it yet. A provider that would use it needs its own ADR first.

## Options considered

- **Chosen:** the decision above.
- Rejected: storing every secret as `oauth`. Connect, revoke, publish and analytics read the kind to pick the right credential rows, and a bot-token credential holds no secret at all.
- Rejected: a free-text kind. ADR-0006 asks for text with a CHECK, so the list stays closed.

## Consequences

- A provider with a new kind of secret needs an ADR and a migration, not only a manifest value.
- Revisit when: a provider needs a secret that fits none of the four kinds.
