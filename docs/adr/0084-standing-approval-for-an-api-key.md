# ADR-0084: Standing approval for an API key

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Spec:** [Security](../architecture/06-security.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md), [Scheduling flow](../architecture/14-scheduling-flow.md), [Goal](../GOAL.md)
- **Amends:** [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md) (what an approval is bound to), [ADR-0027](0027-frozen-scope-vocabulary.md) (what counts as approved for `posts:schedule`)

## Context

Every post an API key writes needs a person's approval of its exact content before it can be scheduled ([ADR-0012](0012-agent-authorship-derived-in-the-database.md), [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md)). That is the right default, and it makes an agent that posts daily useless without a person clicking daily. The goal's third outcome is that approval doesn't slow a trusted agent down.

The rule that must survive is that only people approve. What can change is when the person decides: once, ahead of time, for a narrow and bounded piece of the agent's work.

## Decision

**A standing approval is a person's approval given ahead of time.** It says: posts this API key writes for this channel, scheduled inside this time window, may be scheduled without an approval of each one. It is off until a person grants it.

**What one standing approval covers,** all of it required:
- **One API key.** Not its sponsor, not other keys of the same sponsor.
- **One channel.** A post for three channels needs a standing approval on each; a destination without one goes through the normal approval.
- **One time window,** at most 90 days long. The destination's scheduled time must lie inside it.
- **A daily cap:** the most destinations it may cover per channel per day, counted by the UTC date of the scheduled time. The granter sets it; the default and the maximum are tuning values.

**It does not look at the content.** That is the point, and the risk. In place of the content hash, the destination is bound to the standing approval's id, the key and the scheduled time.

**Who may grant one:**
- A member who may approve (`can_approve`) and reaches the channel, in a session, with step-up, like any approval.
- The key's sponsor may grant one only where the policy allows self-approval, the same rule as [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md).
- Never an API key, an MCP tool or an agent. There is no route a key can call to grant, extend or widen one, and `approvals:decide` stays never grantable.
- It counts as one approval by its granter. Where the policy asks for more than one approval, a standing approval is not enough and the post goes through the normal approval.

**When it is checked,** live, both times:
- **At scheduling:** the standing approval is live (not revoked, not expired, its key not revoked), the scheduled time is inside the window, and the day's cap isn't used up.
- **At the claim,** just before publishing: the same again. Tightening applies at the claim, as for policies ([ADR-0042](0042-approval-policy-defaults.md)).

**What ends its cover of a destination:**
- **A content change by anyone but that key.** The key's own later edits stay covered. A change by a person or another key drops the binding, and the destination needs a normal approval.
- **Revoking it, or revoking its key.** Nothing more publishes under it: the claim refuses, and destinations still scheduled under it go back to waiting for approval at once, so the calendar doesn't show posts that won't go out.
- **A changed scheduled time** that leaves the window or breaks the cap.

**The database stays the backstop.** `CHECK agent_content → approval_required` stays. The destination guard accepts either a person's approval of the content, as now, or a binding to a live standing approval for that key and channel. A rule `authorize()` enforces is also enforced there.

**Every use is visible:**
- Audit events for granting and revoking, and each scheduling under it is recorded with `standing` as its approval source and the standing approval's id.
- The granter and the key's sponsor are notified of each post scheduled under it.
- The channel's settings and the key's page list live standing approvals with their window, cap and use.

**Not covered:** a series the key creates (each repeat is scheduled on its own and checked on its own), publishing at once, and review links.

## Options considered

- **Chosen:** approval ahead of time per key, channel and window, with a cap, blind to content.
- Rejected: approve content patterns or templates ahead of time. Safer, but an agent's posts differ every day, so it would cover almost nothing.
- Rejected: let a key count as exempt under policy `none`. It removes the person from the decision entirely and breaks "a grant never schedules without a human approval".
- Rejected: one standing approval per key for all channels. A leaked key would reach every account at once.
- Rejected: an automatic check of the content (a model or a score) in place of the person. Not repeatable, and it can be steered by the content it reads.
- Rejected: no limit on the window. A forgotten standing approval would stay open for good.

## Consequences

- An agent with a standing approval works end to end without a person, on the channels and days a person chose.
- **The cost:** on a covered channel, a leaked key or a misled agent can publish up to the cap each day until someone revokes it. The cap, the window, the per-post notification and the revoke that stops scheduled posts are what bound that.
- "An approval covers exactly the frozen content" now has one named exception. The glossary's Approval and Scheduling permission entries change with the build.
- A new approval source goes in `policy/approval-policy/scheduling-permission/`, which every scheduling flow and the claim already read.
- A schema change: a table for standing approvals and a binding on the destination, as an expand migration.
- Revisit when: a standing approval is misused in practice, agencies ask for one per brand in place of per channel, or MCP OAuth grants arrive (Phase 3) and need the same.
