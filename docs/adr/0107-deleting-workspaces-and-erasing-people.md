# ADR-0107: Deleting a workspace and erasing a person

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:**
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md): the entry points below join its list, `kronaut_app` loses `DELETE` on `workspaces`, and `sweep_due_webhook_deliveries` leaves out closed workspaces.
  - [ADR-0015](0015-insert-only-audit-log.md): the audit rows and seals of a workspace are deleted with it.
  - [ADR-0045](0045-audit-partition-maintenance-in-the-database.md): erasing a person also nulls `ip_prefix` and `ua_hash` on audit rows, at once instead of after 90 days.
  - [ADR-0020](0020-restore-quarantine-and-instance-fencing.md): a restore starts the 7 days of every closed workspace again.
  - [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): a stored decision may lose the reviewer's address, and nothing else.
  - [ADR-0106](0106-team-members-join-by-invite.md): a closed workspace may be left without an owner. It can then no longer be reopened, so an open one always has one. Erasing a person removes their address from ended invites at once, not after 30 days.
  - [ADR-0040](0040-idempotency-keys-for-every-write.md): requesting or undoing a deletion, erasing oneself and erasing a reviewer take no idempotency key.
- **Enforced by:** nothing yet. Planned: TEN-04 to TEN-07 for the grants and functions; db tests that the app role can neither delete a workspace, date a request back nor undo after 7 days or without an owner, that after the final delete no tenant table holds a row of the workspace, that after an erasure no table holds the person's address or name outside the limits below, and that a decision allows no other change than before; a test that kills the process around the commit and finds the deletion in the log.

## Decision

An owner can delete a workspace, a person can erase themselves, and an owner or admin can erase a reviewer. The operator can do the first two from the command line. No API key, agent or MCP tool can do any of them.

**1. The database keeps the 7 days.** A deletion request closes the workspace at once: nobody gets in and nothing new is sent; a step already under way finishes. For 7 days an owner or the operator can undo it, unless the workspace has no owner any more. The database refuses an earlier final delete, a later undo and an undo without an owner, whatever the app asks. Only one guarded function removes a workspace.

**2. Audit rows go with their workspace.** What stays is a deletion receipt with an id, two times and counts, never a name.

**3. An erased person stays as an empty row.** Everything that identifies them or lets them sign in is removed at once, and it can't be undone.
- What they wrote and decided stays with the workspace, under the bare id. So do their audit rows.
- In each workspace, closed ones included, it counts as leaving under ADR-0106: keys, agents, standing approvals and review links of theirs end, their votes on open requests are void, and what they scheduled stops. An open invite to their address ends, and every invite to it loses the address at once.
- The only owner of an open workspace can't be erased. They hand it over or delete it first.

**4. A reviewer's decision stays as proof.** Their address becomes a placeholder and their name goes, in every link to that address in the workspace. The links are revoked first, so an open request loses the approval and a finished one keeps it.

**5. A deletion log lives outside the database.** Every request, undo, final delete and erasure is written there, by id only, before it is committed. If it can't be written, the action fails. After a restore the operator repeats from it what the backup brought back. An erasure waits while the restore has made the person the only owner of an open workspace again. Erasing a reviewer again is up to an owner or admin.

**Entry points**, all under ADR-0056's rules for definer functions:

| Function | Role | Purpose |
|---|---|---|
| `auth_user_closed_workspaces` | app | Closed workspaces the acting user owns: id, name, date. |
| `sweep_deletable_workspaces` | app | Ids of workspaces whose 7 days are over. Nothing while publishing is paused. |
| `purge_workspace_audit` | app | Delete one workspace's audit rows in batches. Only once its 7 days are over and publishing isn't paused. |
| `delete_workspace` | app | Remove one workspace, its organization if it was the last one, and write the receipts. Only once its 7 days are over, publishing isn't paused and no channel is connected. |
| `erase_person` | app | Point 3, for the acting user only. |
| `workspace_erased_people` | app | Ids of erased people that rows of the current workspace point to. |
| `erase_reviewer` | app | Point 4, in the current workspace only, once every link to the address is revoked. |
| `instance_set_deletion_log` | app | Store the id of the first deletion log, once. |
| `list_pending_deletions` | operator | Ids and request dates of closed workspaces. |

## Why

People have a right to take their data out and to have it removed, and the hosted version can't open without it. A deletion can't be repaired afterwards, and neither can a trace that was never kept, so what is removed, what stays and who holds the last guard must be fixed before the first one runs.

## Rejected

- **Check the 7 days in the app only.** One injected statement could then remove a workspace at once, as it can today.
- **Keep audit rows for a time after the deletion.** They hold ids of people and posts of a customer who asked for removal. The legal check before the hosted launch may still require it.
- **Delete the person's row and all that points to it.** Posts and decisions belong to the workspace, and colleagues would lose them.
- **Hand the person's rows to a shared "deleted user".** Two erased people would become one voter and one author.
- **Delete a reviewer's decision.** Nothing would then show who approved a published post.
- **Keep only the receipts in the database.** A restore brings back a database that doesn't know about later deletions.
- **Keep idempotency keys on these routes.** A stored key belongs to a workspace, which the caller has just left or closed. It also keeps the handler in a larger transaction, so the log would confirm before the commit. Repeating any of them is refused or changes nothing.

## Consequences

- An injection that can set the acting user could erase that person. It can already empty the same row today, so this adds harm but no new way in.
- A backup holds what was deleted until it rotates out: about 5 weeks by default, longer when backups fail.
- What people typed isn't searched: a name inside a post or comment stays. Another workspace's review links to the same address stay too, and so does the name of a channel the person connected, which can be their own, because the channel belongs to the workspace.
- If the data volume is lost, deletions since the last nightly backup are recorded nowhere.
- Once the broker of [ADR-0095](0095-credential-broker.md) runs, revoking tokens and deleting sealed columns go through it. Rows it owns still go with the workspace. If [ADR-0109](0109-the-brokers-global-tables.md) is accepted, an erased person's authenticator secret is useless at once, because their row no longer names it, and the daily purge deletes it within two days. How a person's signer entry, keys and notice address of [ADR-0096](0096-signed-publishing.md) are removed is left to that ADR's build spec.

## Revisit when

The legal check says audit rows must outlive a workspace, or a law or customer needs a deletion without the 7 days.
