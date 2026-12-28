# ADR-0116: A copy that starts under a new instance id counts as a restore

- **Status:** Accepted
- **Date:** 2026-12-27
- **Deciders:** Frederik Schlentc
- **Area:** Operations & security
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (what a changed instance id does), [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (`instance_fence` may also do what a restore does, and `instance_release` does it, instead of releasing, for a copy not marked yet; `instance_fence` still can't release or confirm anything), [ADR-0111](0111-agents-wait-after-a-restore.md) and [ADR-0115](0115-webhooks-wait-after-a-restore.md) (what counts as a restore)
- **Enforced by:** nothing yet. Planned with the build: `RES-05 copy_is_a_restore` in the [security tests](../reference/security-tests.md), db tests that a database that starts under another instance id has no session or review link left and nothing unpaused, that this happens once per change of id, that a release on a copy not marked yet marks it and releases nothing, also for a copy held before this rule, that it happens again for a copy of a database that is still held after a restore, for a copy of a copy and for an id that was used before and then put back by a start or by a release, and that a start under the same id changes nothing.

## Decision

When Kronaut starts on a database that belongs to another instance id, it treats that database as **restored** and does to it what a restore does. This happens before the app answers its first request.

- **What it does:** among other things, every API key, connected agent, standing approval and webhook endpoint pauses until a person confirms it (ADR-0111, ADR-0115). Every session and every review link ends. Publishing is held until the operator releases it, as already today (ADR-0020).
- **Once per change of id.** The database remembers the id it was last marked for. Starting again under that id changes nothing more. A release that goes through, or a start under the id the database belongs to, clears that memory, so a later copy of a database that belongs to another id is marked again under the same new id. Any other id counts as another copy, also one it was marked for earlier, and also while the database is still held after an earlier restore.
- **A release on a copy that isn't marked yet marks it and stops there.** Publishing stays held, and `kronaut release` says so. People confirm first, then the operator runs it again, as after every restore. This covers a copy Kronaut never started on, and one that was held before this rule was built.
- **A copy under the same id stays outside.** Kronaut can't tell it from the original, so the operator still runs `kronaut restore-complete` before the app starts.
- **The original isn't touched.** Its sessions, links, keys and webhooks go on.

## Why

A copy shows an earlier moment, like a backup. It can't know what a person ended after it was made. Until now it held back posts, RSS feeds and webhooks until the release, but trusted agents at once and webhooks after it, unless the operator ran a command.

## Rejected

- **Pause only agents and webhooks, and keep sessions and links.** A session or link that someone ended would work again on the copy. Two kinds of restore would also be harder to explain than one.
- **Pause them at the release.** Until then the copy would accept a key that was revoked after it was made.
- **Refuse to start until the operator runs the command.** It asks for a step that Kronaut can do itself.

## Consequences

- An operator who changes or loses the instance id of a running installation gets the same: everyone signs in again, clients need new review links and their approvals on open requests no longer count, publishing stops until the release, and each agent and webhook has to be confirmed. Putting the old id back undoes none of it. So the id stays the same across deploys and belongs in the backup of the secrets.
- The 7 days of every closed workspace start again (ADR-0107), and a copy of an older moment can bring back what was deleted since. So a start or a release that marks a copy prints the same reminder as `kronaut restore-complete`.
- A start can't know when the copy was made, so it notes nothing in the seal file (ADR-0112). Whoever brings back an older database beside a seal file that was kept still runs `kronaut restore-complete` before the app starts, also under a new id. Otherwise the check of the audit log reports the seals made since as missing. Run later, the command does everything a restore does once more: what people confirmed since is paused again, new sessions and review links end, and publishing stops.
- The app's database role gets this through `instance_fence`. Someone who could run SQL as the app could call it with a made-up id to end all sessions and review links and pause all agents and webhooks in one call, where today this function only stops publishing. It gives them no access.
- A test copy sends no post and no webhook by itself until it is released. It shouldn't be released while the original runs, because posts that are still scheduled would go out from both, and because renewing a channel's sign-in on the copy can end the original's. Channels shouldn't be disconnected on it either, because that can end the original's access.

## Revisit when

ADR-0111 is revisited.
