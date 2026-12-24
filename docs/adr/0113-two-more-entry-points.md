# ADR-0113: A person's own keys and agents, and whether an address is a member's, are entry points

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list)
- **Enforced by:** `packages/db/test/privileges.sql`, TEN-05: the definer function list and its `EXECUTE` grants. `workspace_member_email` is in that list; `auth_sponsored_grants` joins it, with its own refusals, in the migration that creates it.

## Decision

ADR-0056's entry points gain two `SECURITY DEFINER` functions for `kronaut_app`. Both only read.

| Function | Role | Purpose |
|---|---|---|
| `auth_sponsored_grants` | app | The active API keys and connected agents that the acting user sponsors, in all their workspaces, with what they need to recognize each: its name, kind, date and workspace, whether they may revoke it, and for an agent the checked host of its app, if there is one, and the address its sign-in went to. A workspace closed for deletion counts too, as long as it exists. It refuses anyone but the acting user, and never returns a token, a hash or another person's grant. |
| `workspace_member_email` | app | Whether an address belongs to a member of the current workspace: yes or no, never who. |

## Why

- **`auth_sponsored_grants`:** [ADR-0098](0098-second-factor-sign-in.md) shows a person their keys and agents after a password reset, and the same check follows a password change and a factor that is added, replaced, removed or cleared. An agent's app picks its own name, so the name alone doesn't tell the person's agent from a thief's. A closed workspace can be reopened for 7 days ([ADR-0107](0107-deleting-workspaces-and-erasing-people.md)), and its keys work again then. The person confirms the whole list, so reading it, holding back new keys and writing the confirmation must sit in one transaction. `withTenant()` fixes a transaction to one workspace ([ADR-0003](0003-row-level-security-enabled-from-v1.md)), and row-level security shows it no other.
- **`workspace_member_email`:** a review link's invitee can't be a member ([ADR-0090](0090-what-a-reviewer-sees-and-decides.md)), and the app may read no other person's row in `users`. Migration `0053_review_link_votes` shipped this function and TEN-05 allows it, but no ADR listed it.

## Rejected

- **Ask workspace by workspace** for the keys and agents: one transaction per workspace, so a key could be made in one workspace while another is read, and the confirmation would cover a key nobody saw.
- **Return only ids**, as the sweeps do: the page would then need one more read per workspace before it could show a name. The rows are the person's own, so there is nothing to hide from them.
- **Use `workspace_member_profiles`** for the address: it hands out every member's name and email to answer yes or no.

## Revisit when

`auth_sponsored_grants` has to answer about anyone but the acting user, or `workspace_member_email` has to answer about another workspace or say more than yes or no.
