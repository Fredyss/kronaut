# ADR-0112: How the audit log is sealed

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0015](0015-insert-only-audit-log.md) (what a seal covers, and that a copy of it leaves the database), [ADR-0045](0045-audit-partition-maintenance-in-the-database.md) (its open question whether seals need frozen partitions) and [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (one new entry point)
- **Enforced by:** nothing yet. Planned: `AUD-02` for a changed, removed and added row, for the two kinds of upkeep, and for the rights; TEN-04 to TEN-07 for the function; a test with fixed inputs and hashes that fails when a hash version would give another result.

## Decision

Every hour the database seals each workspace's new audit rows: it stores a hash over them, chained to the seal before. An operator's command checks the chain.

- **A seal covers every column of a row except `ip_prefix` and `ua_hash`,** which are emptied after 90 days. It also covers when the seal was made. Its hash version fixes the exact columns and form. A version never changes; a new column on `audit_events` gets a new version, used for new seals only.
- **Only what is over is sealed.** The database refuses an audit row from a transaction that has been open for more than an hour, and a seal leaves out the last two hours.
- **Seals outlive their rows.** They stay when a month is dropped after 400 days, so the chain never has a gap to explain. They go only with their workspace ([ADR-0107](0107-deleting-workspaces-and-erasing-people.md)). A partition needs nothing special before it is dropped.
- **Each new seal is also written to a file outside the database,** by id and hash only. Without that copy, whoever can change a row in the database can also make new seals for everything after it, or remove the newest rows with their seals. The commands that restore a backup note in the same file which seal each workspace had right after it. A restore explains only the seals it really lost; every older copy must still fit.
- **One new entry point** under ADR-0056's rules: `seal_audit_rows(p_workspace, p_limit)`, `SECURITY DEFINER`, for the app role, and only for the workspace it is acting in. It chooses the rows itself and returns what it sealed. The app still can't write `audit_seals`.

**What it doesn't show:** a change made before the row was sealed, a row that should have been written and wasn't, a row that someone with the database owner's login invents after the newest seal, other data that such a person makes the app read instead of the sealed tables, and a change by someone who can alter both the database and every copy of the file.

## Why

The hash form is one-way: a row can't be sealed again as it was at the time, so what a seal leaves out today can never be proven later. The other parts say what "tamper-evident" may be claimed to mean.

## Rejected

- **A secret key in the hash instead of a copy outside.** The app holds the key, so the app would have to compute the seals, and a broken-into app could then seal anything. The key also sits on the same host as the database.
- **Extend `maintain_audit_partitions`.** It would need no new entry point, but it works on all workspaces at once and holds its locks for the whole run.
- **Drop the seals together with their month.** The oldest seal left would point to nothing, and removing the oldest months early would look the same as the normal clean-up.
- **Send the seals to an outside timestamp service.** Stronger, but a self-hosted instance would depend on a third party.

## Revisit when

A customer or auditor needs proof against the operator themselves, or the hourly lock is felt on an instance with many workspaces.
