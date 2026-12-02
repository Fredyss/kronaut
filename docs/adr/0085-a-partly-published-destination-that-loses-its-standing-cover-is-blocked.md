# ADR-0085: A partly published destination that loses its standing cover is blocked

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Spec:** [Security](../architecture/06-security.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md)
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (where a destination goes when its cover ends)

## Context

ADR-0084 sends every destination that loses its standing cover to `draft` with the reason `approval_voided`, "for every way the cover ends". The claim checks the cover again before each item of a destination goes out, including the later items of a thread or a first comment after the main item is live.

When the main item is already live, `draft` is wrong: the post is public on the network but reads as a draft. The later items never go out, and the destination can't be scheduled again, because a destination with a live item refuses to be rescheduled. Normal approvals never meet this case, because content can't change once the main item is live; a standing cover can end then, by a revoke, an expired key, a granter who left or a tightened policy.

## Decision

**A destination whose main item is already live and that loses its standing cover at the claim goes to `blocked` with the reason `policy_denied`,** as any destination does today when its scheduler loses the right to publish after the main item went out.

- Nothing more goes out for it. The live main item stays as it is.
- The granter and the key's sponsor get the same `standing_approval.voided` notice as for a voided destination.
- It keeps its binding while `blocked`. It counts toward that day's cap, like a failed one, since something went out.
- Sending it again is a new scheduling: a person approves it, or the key schedules it again and every check of ADR-0084 holds at that moment.

A destination whose main item is not live yet goes to `draft`/`approval_voided`, as ADR-0084 says.

## Options considered

- **Chosen:** `blocked`, the existing state for a chain that may not continue.
- Rejected: `draft`, as ADR-0084 says. It hides a live post as a draft and leaves the destination stuck.
- Rejected: let the chain finish under the ended cover. Revoking is the only brake (ADR-0084), and it must stop the rest of a thread too.
- Rejected: `failed`. Nothing failed at the network; a person or a rule stopped it.

## Consequences

- Revoking stops a half-published thread where it is; a person finishes or leaves it from the blocked destination.
- The calendar shows such a destination as blocked, not as a draft, so the live main item stays visible.
- Revisit when: a destination state or reason for "stopped after a partial publish" is added for other causes.
