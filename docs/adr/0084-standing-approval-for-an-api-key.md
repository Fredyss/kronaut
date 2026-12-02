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
- **One time window.** It starts when it is granted or later and ends at most 90 days after it is granted. The destination's scheduled time must lie inside it.
- **A daily cap,** set by the granter; the default and the maximum are tuning values.

**It can't be changed once granted.** To move the window or the cap, a person revokes it and grants a new one; the new grant needs step-up and writes its audit event like the first. So no chain of extensions keeps one open past 90 days without a person deciding each time.

**One at a time:** a key has at most one unrevoked standing approval per channel. Two keys on one channel each have their own, and their caps add up; the channel's settings show them together.

**The cap counts** the destinations bound to this standing approval whose scheduled time falls on the same calendar day in the workspace's time zone, in every state but `draft` and `canceled`. A failed one counts; a canceled one frees its place, since nothing went out. Scheduling and the claim both ask whether the count, with this destination in it, is within the cap. The destination being scheduled or moved is the one refused.

**It does not look at the content.** That is the point, and the risk. In place of the content hash, the destination is bound to the standing approval's id and the key. No time is stored in the binding: the window and the cap are worked out from the destination's current scheduled time each time they are checked.

**Who may grant one:**
- A member who may approve (`can_approve`) and reaches the channel, in a session, with step-up, like any approval.
- The key's sponsor may grant one only where the policy allows self-approval, the same rule as [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md).
- Never an API key, an MCP tool or an agent. There is no route a key can call to grant, extend or widen one, and `approvals:decide` stays never grantable.
- It counts as one approval by its granter. Where the policy asks for more than one approval, a standing approval is not enough and the post goes through the normal approval.

**What is checked,** live, when the key schedules or moves a destination and again at the claim just before publishing. When the key schedules or moves, failing any one refuses that call: nothing changes, and a moved destination keeps its old time and its cover. At the claim, failing any one ends the cover. The checks:
- The standing approval is not revoked.
- Its key is not revoked or expired, and the sponsor's current role still allows scheduling, as for any request by a key.
- **The granter still qualifies:** still a member who may approve and reaches the channel. A granter who left or lost the right no longer stands behind it.
- **The post's live policy still fits:** the combined policy of all the post's destinations ([ADR-0059](0059-approval-policy-from-the-destinations-brands.md)) asks for no more than one approval, and allows self-approval when the granter is the key's sponsor. There is no snapshot to fall back on; only the live policy counts.
- The scheduled time is inside the window, and the cap holds.

The window is compared with the scheduled time only, never with the clock. A post scheduled inside the window that publishes after its end, because of a retry or a wait, is still covered.

**What else ends its cover of a destination:**
- **A change to its content or its time by anyone but that key.** The key's own later edits and moves stay covered, while the checks above still hold.
- **Revoking it, or revoking its key.** Destinations still scheduled under it lose their cover at once, not only at their claim, so the calendar doesn't show posts that won't go out.

Nothing else ends the cover before the claim. A granter who leaves, a key that expires or a policy that tightens is caught there, post by post.

**A destination that loses its cover goes to `draft` with the reason `approval_voided`,** the same state, reason and transition as a post whose approved content changed ([ADR-0007](0007-eleven-destination-states.md) stays as it is). That holds for every way the cover ends. No approval request is opened for it: a request needs a requester, and the key may be the thing that was revoked. The granter and the key's sponsor are notified.

**The cover is given when the key schedules, and nothing is remembered after it ends.** A destination back in `draft` goes out again in one of two ways: a person approves it, or the key schedules it again and every check above holds at that moment. So a person's move, unschedule or cancel, or an edit after unscheduling, doesn't lock the post away from the key. It stops that one scheduling; the key can schedule the post again, or write a new one with the same content.

**Revoking is the only brake.** Whoever wants the agent stopped on a channel revokes the standing approval. The screens where a person moves, unschedules or cancels a post scheduled under a standing approval say so and offer the revoke there.

**Who may revoke one** is wider than who may grant, because stopping is always safe:
- Any member who may cancel posts on that channel (`posts:cancel`): the same people who can stop such a post today. Owners and admins are among them; the granter and the key's sponsor are added whatever their role. A contributor, who may edit drafts but not cancel, is not: they ask someone who can.
- In a session, without step-up. A brake doesn't ask for a password first.
- Never an API key, not even the one it covers: keys get no route to standing approvals at all.
- The audit event names who revoked it, and the granter and the key's sponsor are notified.
- Revoking the key itself stays with owners and admins ([ADR-0070](0070-api-key-management-and-rate-limits.md)) and ends the cover the same way.

**The database stays the backstop.** `CHECK agent_content → approval_required` stays. The destination guard accepts either a person's approval of the content, as now, or a binding to a live standing approval for that key and channel. A rule `authorize()` enforces is also enforced there.

**Every use is visible:**
- Audit events for granting and revoking, and each scheduling under it is recorded with `standing` as its approval source and the standing approval's id.
- The granter and the key's sponsor are notified of each post scheduled under it.
- The channel's settings and the key's page list live standing approvals with their window, cap and use, and offer the revoke there to everyone who may revoke, so a granter or sponsor who can't cancel posts still reaches the brake.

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
- **Late notice:** a granter who leaves, a key that expires or a policy that tightens ends the cover only at each post's claim, so such posts stay on the calendar until their time and the granter and sponsor hear of it then. Revoking ends it at once and is the way to act early.
- **The cost:** on a covered channel, a leaked key or a misled agent can publish up to the cap each day until someone revokes it. The cap, the window, the per-post notification and the revoke that stops scheduled posts are what bound that. Canceling one post doesn't: the key can schedule it again.
- **Changing a cap or a window empties the queue:** the revoke sends everything scheduled under the old one to `draft`, and the agent has to schedule those posts again under the new one. No person has to approve them one by one.
- **A person's move, unschedule or cancel is not a brake,** and neither is an edit, which needs an unschedule first. The key can schedule that post again or write a new one. The only brake is the revoke, so it has to be within reach wherever a person who may revoke meets such a post.
- "An approval covers exactly the frozen content" now has one named exception. The glossary's Approval and Scheduling permission entries change with the build.
- A new approval source goes in `policy/approval-policy/scheduling-permission/`, which every scheduling flow and the claim already read.
- A schema change: a table for standing approvals and a binding on the destination, as an expand migration.
- Revisit when: a standing approval is misused in practice, agencies ask for one per brand in place of per channel, or MCP OAuth grants arrive (Phase 3) and need the same.
