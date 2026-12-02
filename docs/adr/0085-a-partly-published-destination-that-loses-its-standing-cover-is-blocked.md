# ADR-0085: A partly published destination that loses its standing cover is blocked

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Spec:** [Security](../architecture/06-security.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md)
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (where a destination goes when its cover ends, and that a canceled one that may have gone out still counts toward the daily cap)

## Context

ADR-0084 sends every destination that loses its standing cover to `draft` with the reason `approval_voided`, "for every way the cover ends": at the claim, which checks the cover again before each item goes out, and at once on a revoke or another's move. Some of those destinations already have a live item: a thread or a first comment still to go out after the main item, or a destination sent again after a partial publish, which keeps its confirmed items.

When the main item is already live, `draft` is wrong: the post is public on the network but reads as a draft. The later items never go out, and the destination can't be scheduled again, because a destination with a live item refuses to be rescheduled. Normal approvals never meet this case, because content can't change once the main item is live; a standing cover can end then, by a revoke, an expired key, a granter who left or a tightened policy.

## Decision

**A destination whose main item is live and that loses its standing cover goes to `blocked` with the reason `policy_denied`,** however the cover ends. A revoke of the standing approval or its key, or another's move, does it at once for a `scheduled` destination; one waiting between items of a thread is stopped at its next claim. That is what any destination does today when its scheduler loses the right to publish.

- Nothing more goes out for it. The live main item stays as it is.
- The granter and the key's sponsor get the `standing_approval.voided` notice, worded so it fits both outcomes: the post lost its standing approval and won't go out unless it is scheduled again. For a blocked one, that means the rest of it.
- It keeps its binding while `blocked`, and after a cancel. It counts toward that day's cap, like a failed one, since something went out; canceling it doesn't free its place. That holds for any canceled destination with an item that went out or may have (`confirmed` or `unconfirmed`; a `sending` item on a destination that is no longer publishing is known unsent), which amends ADR-0084's "a canceled one frees its place". Such a canceled destination stays canceled: an edit can't turn it back into a draft.
- **The ways out:** the key sends it again at a set time (`instant`; ADR-0084 doesn't cover publishing at once) and every check of ADR-0084 holds at that moment, or the key or a person cancels it. A person's send-again needs an approval, and a person can't request one from `blocked`, because an approval request starts from a draft; that is how any agent-written destination blocked by a tightened policy behaves today.

A destination whose main item isn't live yet goes to `draft`/`approval_voided`, as ADR-0084 says. Items go out in order, so "its main item is live" and "any of its items is live" mean the same.

## Options considered

- **Chosen:** `blocked`, the existing state for a chain that may not continue.
- Rejected: `draft`, as ADR-0084 says. It hides a live post as a draft and leaves the destination stuck.
- Rejected: let the chain finish under the ended cover. Revoking is the only brake (ADR-0084), and it must stop the rest of a thread too.
- Rejected: `failed`. Nothing failed at the network; a person or a rule stopped it. It still counts toward the cap the way a failed one does, because what counts is that something went out.

## Consequences

- Revoking stops a half-published thread where it is (at once, or at its next claim if it is waiting between items), and the revoke itself always succeeds. To finish the rest, the key sends it again under a standing approval that still holds; otherwise the key or a person cancels it.
- The calendar shows such a destination as blocked, not as a draft, so the live main item stays visible.
- Revisit when: a destination state or reason for "stopped after a partial publish" is added for other causes.
