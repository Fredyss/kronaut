# PRD-013: Delayed replies and first comments

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

A person or an agent sets how long a reply or the first comment waits after the part before it, and Kronaut sends it then. This builds [ADR-0104](../adr/0104-replies-and-comments-can-wait.md), which holds every rule about what happens. This PRD only says how the rules are built and in which order.

## Slices

1. **Server, API and the approver's view.** Everything below except the composer and the two cancels that Behaviour leaves for slice 2. An agent or API client can set a delay, and everyone who approves sees it.
2. **Composer.** Setting the delay beside a reply or the first comment, once the open composer change (#397) is merged. Until then the composer doesn't open a post that has a delay, and says why, as for any other content it can't show whole. This slice also adds the two cancels of one channel that slice 1 leaves out (see Behaviour).

This file is deleted when slice 2 is on `main`.

## Behaviour

### Setting a delay

- `delayMinutes` on an item of `items` and `variants[].items`: a whole number from 1 to 1440, or null or left out for "at once".
- The main post can't have one: 422 `delay_not_allowed` at the item's `delayMinutes`.
- The delays of one list add up to at most 1440: 422 `delays_too_long` at the list.
- A copy (duplicate, series, evergreen) keeps the delays.
- A destination published by hand from a reminder fails preflight with `delay_needs_automatic` if a part that its network takes has a delay. A part the network doesn't take is left out as today, with its delay, so it blocks nothing.

### Approving

- The delay is in the frozen snapshot and in the content hash of the item, only when it is set. So the hash of a post without delays stays the same.
- Every read of the content shows it: the post, preflight and its MCP preview, and the review link. The post page and the review page show "30 min after the part before" next to the part.

### Waiting

When a part is confirmed live and the next one is to be sent:

| Next part | Destination | `run_at` | `deadline_at` |
| --- | --- | --- | --- |
| Has a delay | `retry_wait` / `part_waiting` | confirmed + delay | `run_at` + 6 h |
| No delay, but a part between the main post and it had one | `retry_wait` / `chain_next` | now | now + 6 h |
| No delay up to here | `retry_wait` / `chain_next`, as today | now | unchanged, and not checked |

- Only parts that go out count. A skipped part and its delay are ignored, so a comment after a skipped reply counts from the main post.
- `part_waiting` is a new reason of `retry_wait`. A part that is retried after it was due has the reason of that retry, and keeps its `deadline_at`.
- The post read gives `nextPartAt` on a live destination that still has a part to send: the time that part is due or will be retried.
- The post page shows that time beside the live destination, with "Cancel the rest" for everyone who may cancel. It cancels only the parts still open on that channel, through `POST …/destinations/:id/cancel`.
- **Not in slice 1:** stopping one channel at two moments. Slice 2 adds both.
  - While a part is being sent or checked, only a cancel of the whole post is recorded, not one for that channel.
  - While a part of one channel waits, another channel that isn't live yet can be stopped only with the whole post, which drops the waiting part too.
- Results are measured from the main post's publish time, starting as soon as it is live, for every thread, and the post page shows them from then on, also after the rest was canceled. The analytics page counts a post once it is published in full, as today.

### What stops a waiting part

Each row of ADR-0104's table, with the place that enforces it:

| Event while it waits | Where | Result |
| --- | --- | --- |
| Cancel (post or destination) | the request | `canceled`, open parts `skipped` |
| Cancel asked while the part before is being sent or checked | when that part is confirmed | the same, without waiting |
| Standing approval or its key revoked | the request | `blocked` / `policy_denied` |
| The connection of a connected agent ends (ADR-0101) | the job that takes its cover, right after | `blocked` / `policy_denied` |
| Any of these ends of cover while the part before is being sent | when that part is confirmed | the same |
| Scheduler, or the sponsor of its key or agent, is no longer a member | when the part before is confirmed, and when due. The removal itself comes with the ADR-0106 build, which stops waiting parts in its own request | `blocked` / `policy_denied` |
| Key expired, granter may no longer approve | claim | `blocked` / `policy_denied` |
| Standing window over | not checked against the clock, as today | goes out |
| A restore paused the key, the agent or the standing approval (ADR-0111), even with its window over | claim | `blocked` / `policy_denied` |
| Approver left | not checked, as today | goes out |
| Scheduler or sponsor lost the right to schedule; the key of a person-approved post revoked or expired | claim | `blocked` / `policy_denied` |
| Stricter approval rules | claim | goes out if a person approved it, otherwise `blocked` / `policy_denied` |
| Channel disconnected or needs sign-in | claim | `blocked`, with today's reasons |
| Main post deleted on the network | the network's refusal | `failed` / `thread_incomplete` |
| Paused or server down past the late limit | claim | `failed` / `thread_incomplete` |
| Restore quarantine | the due sweep | `blocked` / `restore_quarantine` |
| Unclear answer | verifier | never repeated |

A revoke that commits in the same instant as the confirmation of the part before can miss the waiting part. The claim then stops it when it is due, so it never goes out.

`verifying` can't go to `blocked` or `canceled`, so a stop found at the confirmation is a second step in the same transaction: first `retry_wait` / `part_waiting`, then the end state.

### Sending the rest later

"Send again" on a destination whose main post is live, when a person calls it:

- **The post's planned time stays.** `scheduled_*` keep the time of the main post, so the calendar and the approved slot still hold. Only `run_at` and `deadline_at` move.
- **A person's approval covers it** if the chosen time is at most 7 days after the main post went live, whatever the approved slot. Later, it is 422 `rest_too_late`, also where the rules now ask for no approval.
- **A key or agent** is checked as today: the chosen time must lie in the approved slot, or a standing approval must hold. The 7 days apply to it as well.
- The first remaining part goes out at the chosen time, without its own delay. Later parts keep theirs.
- At each claim, a part of a person-approved post that is due more than 7 days after the main post is `blocked` / `policy_denied`. Its due time is `deadline_at` minus the 6 hours.
- An earlier cancel request ends with a person's new schedule, so it can't stop the rest again. While that request is open, a key or agent can't send it again or take it back to draft: 409.
- A post whose rest is scheduled can't be dragged to another time or deleted; cancel the rest first.
- A time zone update doesn't move a destination that is already live.

## Terms and modules

The glossary gains **part**, **live**, **delay** and **waiting part**. A waiting part is not a destination state of its own: the destination is `retry_wait` with the reason `part_waiting`.

Each rule has one owner, and the rest of the code asks it:

| Rule | Owner |
| --- | --- |
| Which part is next, whether it has a late limit | `steps/publish/chain.ts` |
| A due time and its late limit, both ways | `lateLimitOf` and `dueTimeOf` in `@kronaut/core` |
| The 7 days for the rest | `rest-window.ts` in the scheduling permission, with the trigger as a backstop |
| What stops a part found waiting at the confirmation | `steps/publish/stop-waiting.ts` |
| What a person's later send leaves alone | `flow/posts/schedule/live-rest.ts` |

## Database

One migration, all of it named by ADR-0104:

- `variant_items.delay_minutes` and `destination_items.delay_minutes`: `smallint`, null or 1 to 1440, null on the main post. The first is the draft, the second the frozen copy the engine reads.
- The reason `('retry_wait', 'part_waiting')`.
- A trigger on `post_destinations` as a backstop: a live destination bound to a person's approval can't be scheduled for a time more than 7 days after it went live.

It adds nullable columns and rewrites no rows. Going back to the version before while a part waits is safe: the old version sends it without the late limit, or, because it doesn't know the delay in the hash, stops an approved one.

## Relation to open work

- **ADR-0106 (removing a member)** must stop waiting parts in the request that removes the scheduler or sponsor. It also has to handle a destination that is being sent at that moment: the check at the confirmation, built here, does that.
- **The broker (PRD-010)** must take the delay from the frozen content and the due time from its own record of the part before, as ADR-0104 says.

## Tests

- One db test per row of the table above, plus: the sponsor loses only the right to schedule, and the part is stopped when due.
- A changed delay voids an approval; an agent that changes one marks the post as agent content.
- The stored hash of a post without delays, from before this change, still matches.
- A late main post moves the comment by the same amount; other posts go out on the channel while a part waits.
- A part past its late limit isn't sent; one before the first delay still has no limit.
- 7 days: just inside is sent, just outside is refused, for `asap` and a set time, for a person and a key.
