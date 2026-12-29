# ADR-0122: Retiring a Meta app, switching the Instagram login and counting an app's channels are entry points

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list, and which credentials `sweep_expiring_credentials` returns)
- **Enforced by:** nothing yet. `packages/db/test/privileges.sql`, TEN-05, compares the definer functions and their `EXECUTE` grants with an exact list. Each function joins it, with a test of its refusals, in the migration that creates it.

## Decision

ADR-0056's entry points gain four `SECURITY DEFINER` functions. No network process gets one: neither the app nor the broker may execute any of them.

| Function | Role | Purpose |
|---|---|---|
| `retire_provider_app` | operator | Sets one instance app of Facebook or Instagram to `disabled`, resolves its open incidents and writes a `security_events` row, in one transaction. It refuses any other network and any workspace's own app. Whether an app may be retired yet ([ADR-0120](0120-instagram-connects-through-unified-login.md)) is checked by the command. |
| `switch_unified_login` | operator | Stores once, in `instance_state`, when the instance switched to Unified Login, and writes a `security_events` row. Before the switch it refuses without an active Unified app. After it, a further call changes nothing and writes no event, whatever state the app is in. No function or command clears the fact. Restoring a backup from before the switch does, and the operator then switches again. |
| `count_app_channels` | operator | How many channels of one instance app, in all workspaces, aren't disconnected. A number, never which channels or whose. |
| `trg_provider_app_sort_guard` | nobody; it runs only as a trigger on `provider_apps` | Fixes an app's sort: refuses to clear a login configuration id, or to set the first one while any channel, also a disconnected one, belongs to the app. It says only that the app is in use. |

`sweep_expiring_credentials` also leaves out a channel whose app is `disabled`, on every network and for a workspace's own app too. What it returns doesn't change: `(workspace_id, credential_id)`.

## Why

[ADR-0120](0120-instagram-connects-through-unified-login.md) lets the operator retire an app and switch the login, asks the command to say how many channels stop, and forbids changing an app's sort while channels use it. The operator's role has no privilege on tenant tables, so it can't see channels, and it can't write `security_events`. Both limits are ADR-0056's and stay.

Nothing renews the token of a retired app. Such tokens expire first and never leave the front of the sweep's list, so 1000 of them would keep every other channel's token from being renewed.

## Rejected

- **Let the operator's role read channels.** It would see every workspace's accounts to learn one number.
- **Let the operator's role write `security_events` and `instance_state`.** It could then write any event, or clear the switch, which ADR-0120 rules out.
- **Check an app's sort only in the command.** The operator's role may update `provider_apps` directly, and a changed sort leaves channels with the wrong host and secret.
- **Skip retired apps in the job instead of the sweep.** The job sees at most 1000 rows, and those rows would be the skipped ones.

## Revisit when

Another network needs to retire an app, or one of these functions has to tell the operator more than a number.
