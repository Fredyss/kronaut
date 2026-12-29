# ADR-0122: Switching the Instagram login, counting an app's channels and guarding an app's sort are entry points

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list, and which credentials `sweep_expiring_credentials` returns)
- **Enforced by:** nothing yet. `packages/db/test/privileges.sql`, TEN-05, compares the definer functions and their `EXECUTE` grants with an exact list. Each function joins it, with a test of its refusals, in the migration that creates it.

## Decision

ADR-0056's entry points gain three `SECURITY DEFINER` functions. No network process gets one: neither the app nor the broker may execute any of them.

| Function | Role | Purpose |
|---|---|---|
| `switch_unified_login` | operator | Stores once, in `instance_state`, when the instance switched to Unified Login, and writes a `security_events` row. Before the switch it refuses without an active Unified app, and on a database whose server has never started, because `instance_state` has no row yet. After it, a further call changes nothing and writes no event, whatever state the app is in. No function or command clears the fact. Restoring a backup from before the switch does, and the operator then switches again. |
| `count_app_channels` | operator | How many channels of one instance app, in all workspaces, aren't disconnected. A number, never which channels or whose. |
| `trg_provider_app_sort_guard` | nobody; it runs only as a trigger on `provider_apps` | Fixes an app's sort: refuses to clear a login configuration id, or to set the first one while any channel, also a disconnected one, belongs to the app. A refusal never says which channels or whose. |

For a channel whose app is `disabled`, `sweep_expiring_credentials` counts only the expiries that haven't passed, both to select and to sort, on every network and for a workspace's own app too. With none left, the channel is left out. So whoever is warned today before a token runs out still is, and a channel never holds a place because of an expiry that has passed. What the sweep returns doesn't change: `(workspace_id, credential_id)`.

Retiring an app needs no function. The operator's role may already disable an app and resolve its incidents (ADR-0056), and it records the change itself under [ADR-0117](0117-the-operator-role-records-what-it-changes.md).

## Why

[ADR-0120](0120-instagram-connects-through-unified-login.md) stores the switch as a fact that is never undone, asks the command to say how many channels stop, and forbids changing an app's sort while channels use it. The operator's role may only read `instance_state` and has no privilege on tenant tables, so it can neither store the switch nor see channels. Both limits are ADR-0056's and stay.

Nothing renews the tokens of a disabled app. An expiry that has passed keeps its channel at the front of the sweep's list, so 1000 of them would keep every other channel's token from being renewed.

## Rejected

- **Let the operator's role read channels.** It would see every workspace's accounts to learn one number.
- **Let the operator's role write `instance_state`.** It could then clear the switch, which ADR-0120 rules out, or lift a pause without the functions for it.
- **Check an app's sort only in the command.** The operator's role may update `provider_apps` directly, and a changed sort leaves channels with the wrong host and secret.
- **Leave out every channel of a disabled app.** The sweep also feeds the warnings before a token runs out. Without one, nobody learns in time that bringing the app back won't be enough.
- **Skip retired apps in the job instead of the sweep.** The job sees at most 1000 rows, and those rows would be the skipped ones.

## Revisit when

One of these functions has to tell the operator more than a number, or the app needs one of them.
