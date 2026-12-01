# ADR-0077: A key's sponsor is the requester for self-approval

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Approvals
- **Spec:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md)
- **Amends:** [ADR-0042](0042-approval-policy-defaults.md) (self-approval), [ADR-0059](0059-approval-policy-from-the-destinations-brands.md) (DB guards)

## Context

ADR-0042 turns self-approval off by default, and ADR-0059 lets it through only when every source policy allows it. Neither says who the requester is when an API key opens the request. ADR-0013 makes a key act with its sponsor's rights, so without a rule a sponsor could have a key ask for approval and then approve that request as someone else.

The code already gave three different answers:

- **`authorize()` and the decision count** in `steps/approvals/decide.ts` treat the sponsor as the requester. The sponsor's decision is refused, and their approval doesn't count.
- **The request guard** `trg_approval_request_guard` (migration 0032) compares approvals with `requested_by_user_id` only. That column is null on a key's request, so the guard counts the sponsor's approval.
- **The `post.approval_requested` notification** leaves out `requested_by_user_id` only, so it asks the sponsor to approve a request they're not allowed to decide.

## Decision

- **On a request an API key opened, the key's sponsor is the requester for self-approval.** The sponsor's decision is refused, and their approval doesn't count, unless the live policy and the request's snapshot both allow self-approval. These are the same terms as for a user's own request.
- The sponsor is read from `access_grants.sponsor_user_id` when the decision is made, as `authorize()` reads it now.
- **The request guard applies the same rule** (a new migration replaces `trg_approval_request_guard`). The DB stays the backstop for every rule `authorize()` enforces.
- **`post.approval_requested` leaves out the sponsor** in the same way it leaves out a requesting user.
- `post.approved` and `post.rejected` still go to nobody when a key asked, as documented in the publishing pipeline. Sending them to the sponsor would be a separate decision.

## Options considered

- **Chosen:** the sponsor counts as the requester everywhere: `authorize()`, the count, the guard and notifications.
- Rejected: the sponsor counts as an independent approver. A sponsor could approve their own agent's work, which is self-approval with one step in between, and it breaks "only people approve" in spirit.
- Rejected: fix only the notification. The DB guard would stay weaker than `authorize()`, and the backstop exists for the case where the TS check is bypassed or broken.

## Consequences

- A solo owner whose policy has self-approval off can't approve their own key's requests. That is the same as for their own requests; onboarding already turns self-approval on for single-member workspaces (ADR-0042).
- The guard reads `access_grants` while settling a key's request. That's one indexed lookup, on the same tenant.
- Revisit when: a grant kind gets a requester other than its sponsor (for example MCP OAuth grants in Phase 3).
