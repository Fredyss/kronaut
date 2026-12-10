# ADR-0094: The app's column grants on `provider_apps`

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its `provider_apps` row), [ADR-0067](0067-workspace-provider-apps.md) and [ADR-0075](0075-telegram-workspace-bot.md) (their grant lines)
- **Enforced by:** the database tests: TEN-04 in `packages/db/test/privileges.sql` for the exact column grants; `packages/db/test/workspace-apps.sql` for the row rules (a workspace updates only its own apps, never moves one, and never changes an instance app's secret or disables it)

## Decision

ADR-0056's `provider_apps` row for `kronaut_app` reads in full:

| Table | Access |
|---|---|
| `provider_apps` | `SELECT`; `INSERT` per-instance apps (`instance_host <> ''`) and the current workspace's apps (ADR-0067), with `workspace_id` always the current workspace and never changed afterwards; `UPDATE` of these columns only: `status`, `last_verified_at`; the client secret `client_secret_ciphertext`, `client_secret_nonce`, `client_secret_wrapped_dek`, `kek_version`; the bot token `bot_token_ciphertext`, `bot_token_nonce`, `bot_token_wrapped_dek`, `bot_token_kek_version`; and `bot_username`. |

Column grants reach every row, so the row rules stay as they are: `workspace_app_update` keeps updates of a workspace app to the current workspace's rows; `app_health` keeps updates of an instance app away from `disabled`, and `trg_provider_app_instance_guard` keeps them to `status` and `last_verified_at`. `bot_username` is display data that is set only with a sealed bot token.

## Why

Migrations `0039_workspace_provider_apps.sql` and `0045_workspace_app_bot_token.sql` granted these columns, and TEN-04 expects them, but ADR-0056 still lists only the two health columns, ADR-0067 says the app may update a workspace row without naming columns, and ADR-0075 names the four bot-token columns but not `bot_username`. ADR-0056 says the tests match its lists exactly, so the docs and the database disagreed. A column grant is the line that keeps an injection from rewriting other columns, such as `client_id` or `workspace_id`, so the list must be exact.

## Rejected

- A table-level `UPDATE` grant limited by the policies and the trigger alone: the trigger guards only instance rows, and the permissive `app_health` `WITH CHECK` admits `workspace_id IS NULL`, so on its own workspace's rows the app could rewrite `client_id` or `provider`, or set `workspace_id` to NULL and make its app instance-wide. The column grant is the only guard there.
- Keep `bot_username` out of the grant and read it from `getMe` each time: a Bot API call on every page that shows the app, for a name that changes only when the token does.

## Revisit when

A workspace app needs the app role to write another column of `provider_apps`.
