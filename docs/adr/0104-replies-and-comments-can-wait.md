# ADR-0104: A reply or first comment can wait before it goes out

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Publishing pipeline
- **Amends:**
  - [ADR-0055](0055-reply-chains-and-first-comment.md): a later part may wait instead of following at once, and from the first delay on every part has a late limit of its own.
  - [ADR-0011](0011-schedule-bound-as-columns.md): once the main post is live, a person may send its remaining parts at another time, for up to 7 days, under the approval they already have.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): a revoke stops a waiting part at once, not at its next claim.
  - [ADR-0096](0096-signed-publishing.md): from the first delay on, the broker measures each part from its own due time, not from the post's.
- **Enforced by:** nothing yet. Planned: db tests for every row of the table below; one that a changed delay voids an approval and marks agent content; one that a revoke stops a waiting part at once; one that a part past its late limit isn't sent; one that an old approval covers no part due more than 7 days after the main post; and one that a snapshot without a delay keeps its hash.

## Decision

Each part after the main post, a reply in a thread or the first comment, can have a **delay**: whole minutes to wait after the part before it is confirmed live. No delay means at once, as today. The delays of one post add up to at most 24 hours.

- **It counts from the real moment,** not from the planned time. If the main post goes out 10 minutes late, a comment set to 30 minutes still comes 30 minutes after it. It is elapsed time, so a clock change doesn't move it.
- **The delay is approved with the text.** It is part of the frozen content and its hash, so changing it needs a new approval, and an agent that changes it has written content. Whoever approves, a client on a review link included, sees it beside the part. A post without delays keeps the hash it has today.
- **Only on networks that take the part.** Where a network has no replies or no first comment, the part is left out as today. A post that a person publishes by hand from a reminder can't have a delay.
- **From the first delay on, every part has its own due time,** also one without a delay that follows a delayed one: that one is due as soon as the part before it is live. Parts before the first delay keep today's rule, no late limit once the main post is live.
- **The channel stays free.** Other posts to it go out while a part waits.
- **The post isn't finished until its last part is.** It shows as live, with its link, and says when the next part goes out. `post.completed` and `destination.published` come after the last part. Results are measured from when the main post went live, without waiting for the rest.

**What happens to a waiting part.** The live post always stays as it is, and Kronaut never starts a stopped part again by itself.

| While it waits | The part |
|---|---|
| Someone cancels the rest | is dropped at once |
| The standing approval or its key is revoked | is stopped at once (`blocked`) |
| The key expires, or the person who granted the standing approval may no longer approve | is stopped when due (`blocked`) |
| The standing approval's window ends | still goes out: the window is about the post's planned time (ADR-0084) |
| The person who approved it leaves or loses the right | still goes out: a given approval stands, as for any scheduled post |
| The person who scheduled it, or the sponsor of the key or agent that did, is removed or leaves | is stopped at once (`blocked`, [ADR-0106](0106-team-members-join-by-invite.md)) |
| The person who scheduled it loses the right, or the key or agent that scheduled a post a person approved is revoked or expires | is stopped when due (`blocked`) |
| The approval rules get stricter | still goes out if a person approved it; without an approval, or under a standing approval the new rules rule out, it is stopped when due (`blocked`) |
| The channel is disconnected or needs a new sign-in | is stopped when due (`blocked`). If the channel is connected again before that, it goes out |
| The main post was deleted on the network | fails when the network refuses it (`failed`) |
| Publishing is paused, or the server is down | goes out late, up to the late limit a post has, counted from its own due time. After that it fails (`failed`) |
| A restore puts publishing in quarantine | is held like any due post (ADR-0020) |
| The network's answer leaves it unclear whether it went out | is never repeated (ADR-0008) |

A stopped or failed part tells the same people as a failed thread does today.

**Sending the rest later.** A member who may schedule can send the remaining parts of a live post, at once or at a set time. If a person approved the post, that approval still covers parts due within 7 days after the main post went live, because the text is unchanged and the main post went out in its approved slot. After that the rest can only be canceled, and the comment written by hand. The remaining delays between the parts stay. A key or agent can send the rest where it can today: in the slot a person approved, or under a standing approval that still holds (ADR-0085). Another time is for people only. If the post went out under a standing approval alone, a member can't send the rest, because no person approved the text (ADR-0085): the key sends it under a standing approval that still holds, or the rest is canceled and a person writes the comment by hand. If a part may already be live, the person confirms the risk of a duplicate first, as today.

**Editing.** The text and delay of a waiting part can't change once the main post is live, as for every part today. Cancel the rest and write the comment by hand.

**With signed publishing (ADR-0096),** the signed content hash already holds the delay. From the first delay on, the broker allows each part from its due time, which it works out from its own record of the part before it, until the late limit after that. For a standing sign-off, the window is checked against the post's planned time. How a person signs for sending the rest later is settled in that build.

## Why

A comment that follows hours later, with a link or a reminder, is a common way to bring a post back into view, and today every part follows at once. It is a one-way door because it changes what a published post does and what an approval covers: text now goes out in public long after the last person looked at it.

The rule behind the table: a part that waits is treated like a scheduled post, so what stops a post stops the part. The 24-hour limit keeps the time short in which something can go out after its post, and in which an approval, a key or a sign-in can end.

## Rejected

- **A comment as a post of its own, with its own time.** It would need its own approval, and it could go out when the main post never did.
- **A fixed clock time for each part.** When the main post is late or retried, the comment could come right after it or be due before it.
- **Delays of several days.** More can change in between than an approver can foresee. A later push is better as a new post.
- **Mark the post finished as soon as the main part is live.** A finished post is final (ADR-0007), so a comment that then failed would have nowhere to show it.
- **Send a stopped part by itself once the channel is back.** A comment about an offer that ended could go out days later with nobody looking.
- **Comments triggered by likes or views.** That is automatic engagement, which [Scope and risks](../architecture/10-scope-and-risks.md#non-goals) rules out.

## Consequences

- An agent or webhook that waits for `destination.published` waits up to a day longer for a post with delays. The link is readable as soon as the main post is live.
- A post with a waiting part can't be deleted in Kronaut until the rest is canceled, as for a thread that is going out today.
- A canceled rest leaves the channel shown as canceled with a live link, as ADR-0055 already does.
- Every part stays one paid or rate-limited call; a delay adds none.
- The build needs a migration for the delay and for a reason that says a part is waiting on purpose.

## Revisit when

People often ask for more than 24 hours, or parts are often stopped because a sign-in ran out while they waited.
