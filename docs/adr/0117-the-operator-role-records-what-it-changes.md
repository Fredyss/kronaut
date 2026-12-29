# ADR-0117: The operator role may add security events about server apps and signing keys

- **Status:** Accepted
- **Date:** 2026-12-28
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (the access of `kronaut_operator` to global tables)
- **Enforced by:** `packages/db/test/privileges.sql`: TEN-04's exact grant matrix, and refusals for each limit below. `provider-apps.db.test.ts` checks the event of each command there is today. Both come with the migration that makes the grant. No check finds a new command that writes no event.

## Decision

`kronaut_operator` gains one right on a global table that ADR-0056 doesn't list for it:

| Table | Access |
|---|---|
| `security_events` | `INSERT (kind, detail)`, only for a `kind` that starts with `cli.provider_app_` or `cli.signing_key_` |

So in a row it inserts, the database fills in the id and the time, and the person and the address stay empty. The role can't insert an event of another kind, such as a sign-in or a password reset, and can't read, change or delete any. Other events still come from the definer functions it may already run, such as a release, and each function writes its own. What `detail` says is up to the command: the database doesn't check it.

An operator command that changes a server app (an instance-wide `provider_apps` row) or an app's signing keys writes its event in the transaction of the change, so neither exists without the other. The event names what changed by ids and codes, never a secret.

## Why

[ADR-0026](0026-principal-types.md) says what the CLI does is audited as `cli`. The user commands, a restore and a release already leave a security event. The commands for server apps and signing keys left only a line in their own output, although on most networks a workspace without a network app of its own connects its channels through a server app. The role that runs them couldn't insert an event.

A server app belongs to no workspace, so the audit log of a workspace ([ADR-0103](0103-the-audit-log-records-what-went-through.md)) is not the place for these events.

## Rejected

- **A plain `INSERT` on the table:** the role could then write an event about a person, such as a sign-in or a password change that never happened, or date one back. The same holds for every `cli.` kind, because the user commands have theirs there.
- **A `SECURITY DEFINER` function that writes the event:** it could also check what `detail` holds, but it adds an entry point to guard an account of changes that this role is trusted to make in the first place.
- **Triggers on `provider_apps` and `provider_app_keys`:** they would also catch a change made by hand in the database, but they need a definer function, and they see changed columns, not the command that was run. Someone who changes these tables by hand can write the event by hand.
- **Use the app role for the event:** the event and the change would be two transactions on two logins, so one could fail alone.

## Revisit when

Someone other than the operator of the server may run these commands, a command changes something else with this role's own table rights and not through a definer function, or an investigation needs events that the operator's login can't leave out.
