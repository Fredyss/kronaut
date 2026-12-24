# ADR-0109: The broker's global tables, and one for authenticator secrets

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0095](0095-credential-broker.md) ("The app sees only that a secret is set, through a flag the broker writes" and "Clearing a sealed value is a broker action too", both for authenticator secrets) and [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (one new global table, and a third database role's access to global tables)
- **Enforced by:** `packages/db/test/privileges.sql`: TEN-04 compares the grants of `kronaut_broker` with an exact list, which each step of the build extends, and TEN-05 shows it may run no `SECURITY DEFINER` function.

## Decision

**1. Authenticator secrets get a global table of their own, `user_totp_seeds`.**

- Only the broker role reads and adds secrets, one person's rows at a time. The app has no access. Two owner functions delete: `second_factor_clear`, and `purge_instance_retention` for secrets older than a day that no person uses.
- `users` keeps only the id of the secret in use. The app writes that id in the same transaction as the rest of a factor change, and passes it when it asks for a code to be checked. The broker never reads it from `users`.

**2. The broker's role, `kronaut_broker`, reaches only these global tables:**

| Table | Access |
|---|---|
| `provider_apps` | `SELECT`, `INSERT`, `UPDATE`. For the current workspace's apps in full. For an instance app it registers per-instance ones (ADR-0051) and otherwise changes only `status`, never to or from `disabled`, and `last_verified_at` |
| `provider_app_keys` | `SELECT` |
| `provider_app_incidents` | `SELECT`, `INSERT`, `UPDATE` |
| `instance_state` | `SELECT` |
| `user_totp_seeds` | `SELECT`, `INSERT`, the acting person's rows only |

It may execute no `SECURITY DEFINER` function.

## Why

- **The table:** a factor change locks the person's row in `users` and must change the factor, the recovery codes and the sessions together. The broker works in a transaction of its own, so a secret on that same row would make the two wait for each other.
- **The list:** ADR-0056 makes a global table unreachable until an ADR lists it.

## Rejected

- **The broker runs the whole factor change.** It would need write access to sessions, recovery codes and the mail queue, which are the app's.
- **The sealed secret handed back to the app to store.** The app would then write a sealed column.
- **The broker deletes an unused secret itself.** It opens nothing, and the daily purge is needed anyway for setups nobody finished.

## Revisit when

The broker needs another global table: that takes a new ADR.
