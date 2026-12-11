# ADR-0092: OAuth codes are a tenant table

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (its "Instance-wide tables" rule, for `oauth_codes` only), [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list and the scope of `purge_instance_retention`)
- **Enforced by:** the database tests in `packages/db/test/privileges.sql`: TEN-04 for the `oauth_codes` policy and grants and for `oauth_clients` being default-deny, TEN-05 for the definer function list

## Decision

`oauth_codes` is a tenant table: each row carries its `workspace_id`, sits under `tenant_isolation`, and `kronaut_app` gets full DML on it like any other tenant table. `oauth_clients` stays instance-wide and default-deny, as ADR-0088 says.

ADR-0056's entry points gain six `SECURITY DEFINER` functions for `kronaut_app`:

| Function | Purpose |
|---|---|
| `oauth_client_register`, `oauth_client_put_document`, `oauth_client_find`, `oauth_client_consented` | Create, refresh, read and mark consented an `oauth_clients` row. With the purge, the only way to reach that table. |
| `auth_lookup_oauth_code`, `auth_lookup_oauth_token` | Resolve a code or token hash to its workspace (and grant), and nothing else. The caller then works inside `withTenant()`. |

`purge_instance_retention` widens to delete expired `oauth_codes` rows, though that table is a tenant table, and unused `oauth_clients` rows. Reading or writing OAuth codes across workspaces is allowed only in `auth_lookup_oauth_code` and that purge.

## Why

A code holds one workspace's consent: its scopes, units and the grant it creates. As a tenant table, row-level security keeps one workspace from reading another's codes. As a global table, every read and write would need its own definer function, each one a cross-tenant entry point to keep correct by hand. The token endpoint only needs to learn which workspace a code belongs to, so one lookup is enough.

## Rejected

- Keep `oauth_codes` instance-wide (ADR-0088 as written): more definer SQL and isolation checked by code instead of by the database.

## Revisit when

A code must be read without knowing its workspace for anything other than redeeming it, or one code must serve more than one workspace.
