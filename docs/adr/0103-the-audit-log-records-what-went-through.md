# ADR-0103: The audit log records changes, not refused actions

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0029](0029-single-authorization-function.md): "Every decision is audited with `policy_version`"
- **Enforced by:** the `AUD-01` coverage table, which names for every writing route the action it records or why it records none, and tests that a refused edit, schedule and approval write no row. No check covers everything the worker changes, or shows that a row shares its change's transaction.

## Decision

The audit log (`audit_events`) says what changed in a workspace and who changed it. It is not a log of authorization decisions.

- **The code that makes a change writes its row,** in the same transaction, so neither exists without the other. A route that needs no row, such as a new draft, which keeps who made it, stands in the `AUD-01` table with its reason. The worker's own steps that need none, such as waiting for a retry, stand in the publishing pipeline chapter. `authorize()` stays pure and writes nothing.
- **A row about editing, scheduling or approving a post names the approval policy version it was allowed under,** or each version when its channels fall under several policies. A request the system ends, because its time passed, names none.
- **A refused action writes no row.** That covers a caller without the right, an action that still needs an approval, input that fails validation, and a change that conflicts with a newer version or the current state.
- **A refusal that changes something is a change.** The worker blocking a destination at the claim is recorded, and so is a wrong review code, which counts toward locking the link.
- **A read needs no row.** ADR-0090's record of an opened review link stays.

Sign-ins, failed ones included, are not part of this: they go to `security_events`, as before. The rest of ADR-0029 stands.

**Known gaps on this date,** to be closed to match this record. The list may not be complete: a change found without its row, or a row found without its policy version, is a gap too.

- The worker writes no row when it sends a scheduled destination back to draft at the claim because its approval no longer covers it.
- It writes none when it moves scheduled times after a time zone rule changes.
- It writes none when it marks a channel as needing a new sign-in, or a provider app as misconfigured. The routes that connect a channel mark such an app without a row too.
- It writes none when a series ends by itself.
- Taking a stopped destination back to draft (`destination.returned_to_draft`) is recorded, but without the policy version.

## Why

A refused action changes nothing, so the history of a post doesn't need it. Rows are insert-only and kept for 400 days, so a key stuck in a loop could fill the log with refusals that nobody can remove. The choice is one-way for the past: a refusal that was not recorded can't be added later.

## Rejected

- **Record every refusal.** The transaction of a refused action rolls back, so its row needs a second write of its own, and a limit against flooding. A limited log of refusals is incomplete anyway.
- **Record refusals of API keys and agents only.** The same cost for part of the picture.
- **Write the row inside `authorize()`.** It would no longer be pure, and it runs before the change, so it would record changes that then fail.

## Revisit when

A customer or an auditor asks who tried and was refused, or a leaked key has to be investigated and its refused actions are missing. The columns for it (`decision`, and `outcome` with `denied`) are already in the schema.
