# ADR-0108: Send again and authenticator secrets with the broker

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0095](0095-credential-broker.md) ("A send that may have reached the provider is never repeated on the app's word", and "The app sees only that a secret is set, through a flag the broker writes" for authenticator secrets) and [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (one new global table, and a third database role's access to global tables)
- **Enforced by:** nothing yet. Planned: broker tests for every row of the send record's outcome table in [PRD-010](../specs/PRD-010-credential-broker.md), and TEN-04 in `packages/db/test/privileges.sql`, which gets an exact grant list for `kronaut_broker`.

## Decision

**1. "Send again" keeps working until signed publishing exists.**

- Until [ADR-0096](0096-signed-publishing.md) enforces sign-offs, the broker accepts the app's request to repeat a send whose outcome is unknown. It is made when someone schedules the destination again and confirms the duplicate warning.
- Only a person in a session may confirm. An API key, a connected agent, the assistant, a series, an evergreen pool and a feed can't; their destination waits for a person. The broker can't check this itself until ADR-0096, the app does.
- The request names the one send it repeats. It works once, only when that send is no longer running in the broker, and not after a restore. If the repeat is refused, the first send may still be live, so another one needs a new confirmation.
- Nothing else repeats such a send: no retry, no worker, no restart and no reaper. For those, ADR-0095's sentence holds as written.
- This ends when ADR-0096 enforces sign-offs. From then on a repeat needs a new sign-off, as that ADR says.

**2. Authenticator secrets get a global table of their own, `user_totp_seeds`.**

- The broker role alone reads and writes it, one person's rows at a time. The app has no access to it. Two owner functions delete from it: `second_factor_clear`, and `purge_instance_retention` for seeds older than a day that no person uses.
- `users` keeps only the id of the seed in use. The app writes that id in the same transaction as the rest of a factor change, and passes it when it asks for a code to be checked. The broker never reads it from `users`.

**3. The broker's role, `kronaut_broker`, gets only these global tables:**

| Table | Access |
|---|---|
| `provider_apps` | `SELECT`, `INSERT`, `UPDATE`. For the current workspace's apps in full. For an instance app it registers per-instance ones (ADR-0051) and otherwise changes only `status`, never to or from `disabled`, and `last_verified_at` |
| `provider_app_keys` | `SELECT` |
| `provider_app_incidents` | `SELECT`, `INSERT`, `UPDATE` |
| `instance_state` | `SELECT` |
| `user_totp_seeds` | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, the acting person's rows only |

It may execute no `SECURITY DEFINER` function.

## Why

- **Send again:** without signed publishing the broker can't tell a person's request from the app's. Refusing would take a button from people, while the app could still ask for the same content as a new post. What a post may contain and who allowed it is ADR-0096's question, and it closes this one too.
- **The table:** a factor change locks the person's row in `users` and must change the factor, the recovery codes and the sessions together. The broker works in a transaction of its own, so a secret on that same row would make the two wait for each other.
- **The list:** ADR-0056 makes a global table unreachable until an ADR lists it.

## Rejected

- **Switching "Send again" off for unconfirmed posts until ADR-0096.** It keeps ADR-0095 to the letter. People would duplicate the post and have the copy approved instead, for almost no added safety.
- **The broker runs the whole factor change.** It would need write access to sessions, recovery codes and the mail queue, which are the app's.
- **The sealed secret handed back to the app to store.** The app would then write a sealed column.

## Revisit when

ADR-0096 enforces sign-offs: point 1 ends then.
