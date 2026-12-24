# ADR-0111: Agents and standing approvals wait for a person after a restore

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (what a restore holds back), [ADR-0070](0070-api-key-management-and-rate-limits.md) (one more status of a key: paused), [ADR-0084](0084-standing-approval-for-an-api-key.md) and [ADR-0101](0101-standing-approval-for-a-sign-in-agent.md) (what ends the cover of a post; 0101 once accepted), [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (a paused connection can't renew its sign-in, and unfinished sign-ins are void)
- **Enforced by:** nothing yet. Planned with the build: `RES-01 restore_pause` in the [security tests](../reference/security-tests.md), db tests that after an import, also of an older backup, and after `restore-complete` no restored API key or access token gets in, no refresh token is exchanged and no post is covered, until a person confirms; that no key, agent or system job can confirm; and that a new key made after the restore works at once.

## Decision

Every restore puts each API key, connected agent and standing approval it brings back into a **restore pause**. A paused one does nothing until a person confirms it. A restore is an import, or `kronaut restore-complete` after the database came back in any other way. That command has to run before the app starts, because a copy of the database files pauses nothing by itself. After either of these, a backup from an older version is paused when its schema is migrated, also before the app starts.

- **What pauses:** every key and connected agent that isn't revoked or expired when the restore ends, and every standing approval that isn't revoked, one by one, in every workspace. A standing approval whose window has ended pauses too, because it still covers a post that goes out late (ADR-0084). It can't be confirmed any more, so such a post doesn't go out. A second restore pauses all of it again.
- **What a pause stops:** a paused key or connected agent can't read or write anything, and its app can't renew its sign-in. A paused standing approval covers no post. While publishing is still held after the restore, ADR-0020 decides what happens to a post that comes due, like any other. Once publishing is released, a post that comes due while its agent or its standing approval is paused doesn't go out. It ends as if that agent or approval had been revoked, and a person, or the agent once it is confirmed, schedules it again.
- **Series and evergreen posts of a paused agent wait.** They go on once the agent is confirmed. Dates that pass meanwhile are skipped, and a repeat that is already scheduled follows the rule above. If the agent is revoked instead, the series stops until someone who may schedule resumes it, and the evergreen post leaves the pool, as always.
- **Who confirms:** an owner, or an admin who reaches the whole workspace, in the app, with recent authentication (ADR-0098). For a standing approval, that person must also be allowed to grant the same one today (ADR-0084). The person who granted it stays its granter.
- **One at a time, the agent first.** There is no "confirm all". Confirming an agent doesn't confirm its standing approvals.
- **Nothing else confirms.** No key, agent, command or passing of time does it.
- **A confirmation changes nothing else.** The rights, the expiry, the window and the cap stay as they were, and time keeps running during the pause.
- **Revoking works during the pause,** for the same people as always.
- **What is made after the restore isn't paused:** a new key, or an app that a person connects again. A sign-in that wasn't finished before the restore is void.
- **The database holds the pause.** It gives a paused key or agent no rights, lets a paused standing approval cover no post, and refuses a confirmation by anyone but an owner or such an admin.

## Why

A backup shows an earlier moment. It can't know which keys, agents and standing approvals a person ended after it was made. Only a person knows that, so a person decides.

## Rejected

- **End all of them, like sessions and review links.** A new link or sign-in takes a minute. A new key must be put into every integration by hand.
- **Only warn the operator.** The person who runs the restore often isn't the one who knows the agents of each workspace, and a warning is easy to miss.
- **One button for all.** People would press it without looking at the list.
- **Let the operator confirm from the command line.** That person may not belong to the workspace at all.

## Consequences

- Integrations stand still after a restore until someone looks at each one. In a workspace with many keys that takes a few minutes.
- A connected agent often has to sign in again anyway. Such an app gets a new sign-in token about every hour, and the backup knows only the old one. Confirming helps when the app didn't renew after the backup was made. If the app has to sign in again, revoke the old connection instead of confirming it.
- A workspace whose owners and admins may not approve posts can't confirm a standing approval. Someone who may revokes it, and it is granted again.
- Members and their roles come back as the backup held them, so the operator checks them before anyone confirms.

## Revisit when

Restores become so frequent that confirming gets in people's way, or Kronaut keeps a record outside the database of what was revoked.
