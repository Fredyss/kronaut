# ADR-0093: The media import sweep is an entry point

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list)
- **Enforced by:** the database tests in `packages/db/test/privileges.sql`: TEN-05 for the definer function list and its `EXECUTE` grants, TEN-06 for sweeps returning ids only

## Decision

ADR-0056's entry points gain one `SECURITY DEFINER` function for `kronaut_app`:

| Function | Role | Purpose |
|---|---|---|
| `sweep_media_imports` | app | Media imports to settle: pending for over 7 days, still fetching 24 hours after their last update, or finished over 7 days ago. The media GC job re-checks each row inside `withTenant()`, fails the stale ones as `stalled` and deletes the expired ones. |

It follows ADR-0056's sweep rules: it returns `(workspace_id, id)`, caps the batch at 1000 and orders by `workspace_id, id`. Its work stays in the database, so the pause rule does not bind it, yet it returns nothing while publishing is paused, like `sweep_media_gc`.

## Why

Migration `0026_media_imports.sql` shipped this function with the link import, and TEN-05 allowlisted it, but no ADR listed it. ADR-0056 says the tests match its lists exactly, so the docs and the database disagreed. Media imports are a tenant table, and without a sweep the hourly GC job could not find stale imports across workspaces.

## Rejected

- Walk `sweep_workspaces` and query `media_imports` per workspace: one query per workspace every hour to find rows that are almost always absent.
- Enqueue a delayed settle job per import: a job per import for a cleanup that one hourly pass already covers, and a lost job would leave the URL, which can hold a token, on the row.

## Revisit when

An import cleanup needs more than the ids, or causes an effect outside the database.
