# PRD-021: Answering comments from the networks

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-30

## Goal

This covers [#528](https://github.com/Fredyss/kronaut/issues/528) and builds [ADR-0130](../adr/0130-people-answer-comments-from-the-networks.md) and [ADR-0131](../adr/0131-an-agent-that-reads-strangers-only-drafts.md).

Kronaut counts comments today but doesn't show them. After this PRD:

- one page lists new comments under posts published through Kronaut, by channel;
- a person answers there;
- the person's own agent reads the comments and drafts answers, and a person sends each one.

It isn't needed for the first release or for the current deployment.

## Scope

**In:** reading, listing, marking as done, removing a comment from Kronaut; writing and sending an answer; two agent tools; Instagram first, Bluesky second.

**Out (non-goals):**

- Automatic answers, answer templates, sending several at once.
- Private messages, mentions, comments under posts made elsewhere, and comments on ads. For a post boosted as an ad, Instagram may mix the ad's comments in; they are shown like the others, because they can't be told apart.
- Hiding or deleting comments on the network, and liking them.
- Judging comments: sentiment, spam scores, priorities. Kronaut calls no model ([ADR-0118](../adr/0118-people-bring-their-own-agent.md)).
- Webhooks from the networks. Reading on a schedule is enough at first; see [Reading](#reading).

## Terms

The [Glossary](../../GLOSSARY.md) has **comment**, **audience comment** and **answer**. Here also:

- **Read:** one request round for the comments of one live post. It is **complete** when Kronaut got every comment the network shows, or its limits of 200 comments and 50 replies when there are more.
- **Covered:** the part of the comments that a complete read answers for. A comment older than, or as old as, the oldest one a cut-off read returned isn't covered, nor is a reply under a comment that isn't covered or has more than 50 replies. Only a covered comment can be missing.
- **Emptied:** a stored comment without its text, author, time and the network's id of the comment. On Bluesky that id holds the author's permanent account id. The row keeps Kronaut's own id, so the answer still has its place, and a keyed hash of the network's id, so a comment that comes back is recognised.
- **Target:** the comment an answer is really posted under. On Instagram an answer to a reply has the top-level comment as its target; otherwise the target is the comment itself.
- **Sender:** the person who presses "Send".

"Reply" stays what it is: a [part](../../GLOSSARY.md) of a post. An answer is never called a reply, and `comments` in the code stays the table of members' comments.

## What the networks allow

Checked on 2026-12-30; sources and details are in [Provider facts](../reference/provider-facts.md) under "Audience comments". "Kronaut asks for it" means the permission is in today's sign-in.

| Network | Reading | Answering | Permission | Review by the network | In this PRD |
|---|---|---|---|---|---|
| **Instagram** | yes, 50 a request | yes, under a top-level comment | `instagram_business_manage_comments`; Kronaut asks for it | none for the operator's own accounts and testers; App Review and business verification for customers, as for publishing | slice 1 |
| **Bluesky** | yes, public | yes, an ordinary post in the thread | none beyond today's | none | slice 4 |
| Mastodon | yes | yes | `read:statuses` and `write:statuses`; Kronaut asks for both | none | later, small |
| Threads | yes | yes | `threads_read_replies`, new; `threads_manage_replies`, asked for | App Review for the new one; every channel reconnects | later |
| Facebook Page | yes | yes | `pages_read_user_content`, new; `pages_manage_engagement`, asked for | App Review for the new one; every channel reconnects | later |
| YouTube | yes, 1 unit | yes, 50 of 10,000 units a day for the whole install | `youtube.force-ssl`, new | Google's verification again | later |
| LinkedIn | only with the Community Management API | the same | `r_organization_social_feed`, `w_organization_social_feed` | registered companies only; text at most 48 hours, profiles 24 | no, Kronaut has no LinkedIn Pages |
| X | yes, paid per comment read | since 2026-02-23 only to someone who mentioned or quoted the account | today's | none | no |
| TikTok | not with the API Kronaut uses; another product, TikTok API for Business, documents it | not checked | a separate app | separate | no |
| Pinterest | no comment endpoint found | no | none | none | no |
| Discord, Telegram | chats, not comments under a post | | | | no |

**Why Instagram first:** its permission is already granted on connected channels, so nobody reconnects, and it is where the customers' comments are. **Why Bluesky second:** it needs no review, and a second network shows whether the provider interface fits more than one. **When the order turns around:** if check 1 [before the build](#before-the-build) shows that Meta hides the comments of people without a role in the app until App Review, Bluesky goes first and Instagram second. The order is a two-way door.

## Before the build

| What | Why |
|---|---|
| ADR-0130 and ADR-0131 accepted | They fix who sends, what is kept and what an agent may hold |
| PRD-010 slice 4 on `main` (#519) before slice 1 | Nothing else works on `packages/providers` while it is open, and slice 2 follows its send record |
| The checks below on a real app | The documentation leaves them open |
| A security review of slices 2 and 3, besides the normal one | They open a new way out to the public and a new way in to the agent |

**Checks on a real Instagram app,** with a test account and a second account that has no role in the app:

| # | Question | If not |
|---|---|---|
| 1 | Does an app with Standard Access return the comment of the second account? | Slice 1 works for the operator only after App Review, and Bluesky goes first |
| 2 | Are `username` and `from` returned for it? | The page shows "Someone" |
| 3 | Do `replies` hold the channel's own answers, those written in the Instagram app too? | "Answered" shows only for answers sent from Kronaut, an unclear answer stays `unconfirmed` until a person settles it, and after a restore a draft from the backup can only be answered on Instagram |
| 4 | What does a deleted comment, a hidden one and one of a blocked account look like in the next read? | Missing means emptied, so only a hidden one that still comes needs a mark |
| 5 | Does a second read page work past 50 comments? | A read is complete only up to 50 |
| 6 | Does a boosted post return the ad's comments, and can they be answered? | If they come and can't be answered, a refused answer says so and links to Instagram |

PRD-019 later moves Instagram to another login. Its permission list already has `instagram_manage_comments`. Whichever PRD lands second repeats checks 1 to 6 on the other login.

## Who may do what

| Action | Who | Also needs |
|---|---|---|
| See comments and answers (`audience:read`) | every member except the role client; an agent with the scope | reaching the channel |
| Mark as done, or take that back | whoever may draft an answer; session only | nothing |
| Draft or change an answer (`answers:draft`) | owner, admin, editor, contributor; an agent with the scope | reaching the channel |
| Send an answer (`answers:send`) | owner, admin, editor, and only as [ADR-0130's table](../adr/0130-people-answer-comments-from-the-networks.md#decision) says; session only | a sign-in or confirmation within 12 hours, as for approving |
| Say "It is there" of an `unconfirmed` answer, or discard it | owner, admin, editor; session only | reaching the channel. It sends nothing, so no approval is owed, as when a post is marked published. "Send again" is a send and needs all of the row above |
| Remove a comment from Kronaut | owner, admin, editor; session only | nothing, because it only takes data away |

- **The post beside a comment** follows the rules for reading posts: its id, line and thumbnail are left out for whoever doesn't reach every channel of the post, and for a grant without `posts:read`. Tests: a post on two channels with access to one, and a key without `posts:read`.
- `answers:send` joins `NEVER_GRANTABLE_ACTIONS`. A reviewer reaches none of this.
- "May approve" is `memberships.can_approve`, so a contributor with that flag still can't send, because the role lacks `answers:send`.
- The check is one function in `policy/approval-policy/answer-permission.ts`. The route and the send step both ask it, and a trigger refuses every change into `sending`, whatever the state before it, under any actor but a person who is a member with a role that may send. For an answer an agent wrote in, it also asks for `can_approve`, as the database does for posts. The finer rules of the policy stay in the function, also as for posts. So neither the clean-up nor a job can send an `unconfirmed` answer again.
- **Every row of ADR-0130's table that fits has to hold.** The tests go through all combinations of who changed the text last (the sender, another person, an agent), whether an agent ever wrote in it, the policy, self-approval on or off, `can_approve`, and whether the sender is the agent's sponsor. One of them by name: an approver who isn't the sponsor rewrites an agent's draft under `required` without self-approval, and is refused.

## Reading

- **What:** destinations with a confirmed send record, whose id on the network the broker takes from there, as analytics does, that went live in the last 30 days, on an `active` channel whose network has the ability and whose granted permissions include it. A post deleted in Kronaut is left out of reading and of every list. A destination counts as soon as its main post is live.
- **When:** every hour for 3 days, every 6 hours until day 7, then every 12 hours until day 30. "Check now" on the page asks again, at most once in 5 minutes per channel. A read that failed or stayed partial is tried again after 15 minutes, then after twice as long each time, up to 3 hours, and never later than the normal time. These are tuning values, except that the normal time is at most a quarter of how long a comment may stay unseen: 12 hours for 48. So a few failed reads never empty a comment.
- **How much:** the newest 200 top-level comments of a post with up to 50 replies each. Past that the page says "More comments on Instagram" with the link.
- **The broker reads and stores.** The app calls `audience.read` with a destination. The broker fetches all pages, writes them in one transaction and returns only the outcome. So the network's ids, which later decide where an answer goes, are written by the broker alone ([ADR-0095](../adr/0095-credential-broker.md)).
- **One read at a time per post.** The broker takes a lease in `audience_reads` with an id for the read and an expiry just past the action's deadline. Only a read that still holds its lease may store its result.
- **It never takes from publishing.** Reads have a rate bucket of their own, below the network's limit. When the network answers `rate_limited`, reading that channel stops until the time it names, or for an hour.
- **Why not Meta's webhooks yet:** they bring comments sooner, but need another public address, a subscription per account and a second path with its own failures, and a read has to run anyway to notice deleted comments.
- **While publishing is paused** or after a restore, reading goes on, because it changes nothing outside. But it never refreshes a credential then, as no other work does: a restored copy could use up a refresh token that the original still needs. A channel whose credential has run out waits for the release, and its comments are emptied after 48 hours as always. A closed workspace isn't read, but its comments are still emptied on time.

### Every outcome of a read

| Event | Stored comments | What people see |
|---|---|---|
| Complete, a comment is new | stored as new, `seen_at` = now | in the list, counted as new |
| Complete, a comment is known | `seen_at` = now; a changed text replaces the old one and the comment is new again | "Changed" beside it |
| Complete, a covered one is missing | emptied at once | it leaves the list; an answer to it says "The comment is no longer on Instagram" |
| It comes back | filled again; its state "done" stays | in the list |
| It comes back after a member removed it | stays empty | stays away |
| The network hides comments or they are switched off | an empty complete read, so as "missing" | the same |
| A comment of the channel itself | stored as the channel's; never new. It can [settle an answer](#every-outcome-of-a-send) | "Answered" beside the comment it was written to: the one Kronaut's own answer names, else the comment above it |
| Partial: a later page fails | what came is stored; nothing counts as missing; tried again soon | the time of the last complete read |
| More than 200 comments, or more than 50 replies under one | what came is stored; those not covered keep their `seen_at` and are emptied after 48 hours unless a read shows them again | "More comments on Instagram"; at an emptied one "Kronaut no longer reads this comment", never that it is gone |
| `transient` | unchanged; tried again soon | the time of the last complete read |
| `rate_limited` | unchanged; the channel waits, then is read first | the same |
| `auth_expired` | the broker refreshes and reads again once | nothing |
| `auth_expired`, or a credential due for a refresh, while publishing is paused | unchanged; no refresh; read again after the release | the time of the last complete read |
| `auth_revoked` | the channel needs a reconnect, as with any call; comments are emptied after 48 hours | the usual notice |
| Permission missing, by the granted scopes or by the network's answer (codes 3, 10 and 200 to 299, or 100/33 while the post itself can be read) | that run stops for the channel; tried again later, and at once after a reconnect | "Connect the channel again" |
| `app_config` | the app is flagged, as with any call | the usual notice |
| `permanent`, the post is gone | reading stops for the post until the channel is connected again; its comments are emptied in the same transaction | "The post is no longer on Instagram" |
| Any other `permanent`, or an answer that can't be read | unchanged; tried again soon and logged without text | the time of the last complete read |
| The broker is down | unchanged; tried again soon | the time of the last complete read |
| Two reads of one post at once | the second finds the lease and ends | nothing |
| A read ends after its lease ran out, or dies | the result is dropped; tried again soon | the time of the last complete read |
| The channel was disconnected, or the post deleted, during the read | the result is dropped | nothing |

### When a comment is emptied

One function in `records/audience/` does it, and nothing else clears these columns:

| Event | When |
|---|---|
| A complete read covers it and no longer shows it | in the transaction that stores the read |
| No read has shown it for 48 hours, or for the shorter time in the provider's manifest, for whatever reason | by the hourly task, which starts two hours before the limit so that the limit is the latest |
| The post went live more than 30 days ago | reading ends, so 48 hours after the last read |
| The channel is disconnected, or a Meta deletion or the retention of [ADR-0060](../adr/0060-provider-data-retention.md) wipes it | in that transaction |
| A member removes the comment | at once, for good. What happens to its answers is [below](#when-a-comment-or-its-post-goes-while-an-answer-is-open) |
| A member or an agent deletes the post in Kronaut | in the transaction that deletes it |
| The post is erased 30 days after it was deleted | the rows go with the post, answers included |
| The workspace is deleted | the rows go with it |
| A restore brings emptied comments back | the task runs before the first read and empties what is past the limit. A comment a member had removed after the backup can come back; the restore steps in the self-hosting guide say so |

Emptying is a hard promise to outsiders, so the task doesn't wait for a pause of publishing, and its run in `cron_runs` says how many comments it emptied. Once `kronaut doctor` exists, it also reports a comment with text whose `seen_at` is past the limit.

### When a comment or its post goes while an answer is open

Nothing that is public, or may be, disappears because someone tidied up.

| Answer | A member removes the comment, or the one that is its target | Someone deletes the post |
|---|---|---|
| `draft`, `failed` | deleted if it answers this comment; stays, but can't be sent, if this is only its target | `discarded` |
| `sending` | 409 "An answer is being sent. Try again in a moment"; the clean-up ends that state after about 5 minutes | the same 409, as for a destination that is publishing |
| `unconfirmed` | stays, under "A comment that is no longer here", and can still be settled or discarded | a person may delete the post after a notice that an answer may be live; the answer stays `unconfirmed` until the post is erased. A key or agent gets 403, as for an unclear destination |
| `sent` | stays with its link | stays until the post is erased |

When a comment is emptied for any other reason, a read, the 48 hours, a disconnect or a wipe, its answers stay as they are: a draft can't be sent, a send under way ends as its table says, and an `unconfirmed` one can be settled.

**When a commenter asks:** they can delete the comment on the network, and Kronaut follows with the next complete read, at most 12 hours later, or after 48 hours when reading fails or the post has more comments than Kronaut reads. Or a member presses "Remove from Kronaut", which works at once. The guide explains both. Kronaut then holds data of people who never dealt with it, so the privacy page and the self-hosting guide gain a paragraph. The legal check of that text belongs to the hosted launch, like the open one in [Licensing](../architecture/12-licensing.md).

## The page

- **"Comments"** in the main navigation, with the number of new ones. Filter by channel and by brand; new first, then by time. Each entry shows the network, the channel, a line of the post with its thumbnail, the author's name, the text, and "Open on Instagram".
- **States of a comment:** new, answered, done. "Answered" comes from an answer that is live, wherever it was written. "Done" is a click for a comment that needs no answer.
- **The post page** gains the same list for its own comments, apart from "Post comments", which are the members' own. Its heading says "On Instagram".
- **Plain text only.** Links in a comment aren't clickable and no picture is loaded from the network. Hidden characters and reversed text get the marks that an approval request shows.
- **Nothing by email** at first. The count in the navigation is the only sign.

## Answering

1. A person writes in the box under a comment, or finds a draft there. "Draft by Claude (connected agent)" names who wrote it.
2. Above "Send" stand the channel's name, the exact text, and the warnings of `content-warnings.ts`, applied to the answer: hidden characters, direction controls, suspicious links. For an agent's draft every link is listed with its host, also a harmless one.
3. "Send" carries the version of the draft, a hash of the comment as the page showed it, and the ids of the channel's answers the page showed under the target.
4. The answer goes out once. The page shows it under the comment with its link.

- **One open answer per comment.** A second person who starts sees the first draft. An agent can write a draft only where there is none, or change its own that no person has touched.
- **Who counts as the writer** is the last person who changed the text; an agent that ever wrote in it is remembered for good. `answers.agent_grant_id` names that agent. A trigger sets it from the actor and nothing clears it, so the sponsor of the agent is still known after a person has changed the text. One is enough, because only one agent can ever write in an answer.
- **An answer to a reply** goes under the top-level comment on Instagram, its target. The page says so before sending. The answer names the comment it answers, and its send record the target.
- **Limits:** the provider declares the length of an answer. Instagram documents none, so Kronaut takes the caption's limits, as for the first comment.
- **Short links and signatures** aren't used in answers.

### States of an answer

`draft → sending → sent`, with `unconfirmed` and `failed` beside `sent`, and `discarded` from `draft`, `failed` or `unconfirmed`. `unconfirmed` also goes to `sent`, or to `sending` when a person sends again. `failed` goes back to `draft` with a change or with "Send". There is no approval request and no schedule.

### Every outcome of a send

The broker action `answer.send` follows the write-ahead of [PRD-010](PRD-010-credential-broker.md#the-write-ahead-transaction): it writes its record before the public call and settles it after. The record is `answer_sends`, which only the broker writes: answer, channel, target (Kronaut's own id, never the network's), text hash, `send_id`, `open`, `confirmed` or `refused`, times, the restore epoch, the network's id of the answer. The app names the answer; the broker works out the target from the comment's row and looks up its network id in the write-ahead, so an emptied target stops the send there.

| Event | The answer | What the sender sees |
|---|---|---|
| The network accepts | `sent` with id and link | the answer under the comment |
| The draft changed since the page showed it | stays `draft` | 409; the new text |
| The comment's text changed since | stays `draft` | 409; the new comment |
| An answer of the channel is there that the page didn't show | unchanged | 409; that answer. So nobody sends what is already live without seeing it, after a restore above all |
| Signed publishing is enforced (ADR-0096) | unchanged; the broker itself refuses, a first send and "send again" alike, until it can check a sign-off for answers | the box is gone; "Answer on Instagram", with the link |
| The comment or its target was emptied before the send, or the target was removed | stays `draft`; when the comment itself was removed, the draft is gone already | "This comment is no longer there" |
| The sender may not send it | unchanged | 403 with the reason: who can |
| The policy asks for two approvals or more | unchanged | "Answer on Instagram", with the link |
| The last sign-in is too old | unchanged | the usual confirmation, then the same button |
| The post was deleted | `discarded` with the post | 404, as for the post |
| Publishing is paused, or the workspace is closed | unchanged | the usual notice |
| The answer was in the backup of a restore, and its comment wasn't read again yet | unchanged | "Checking Instagram first"; the read starts at once. If no complete read covers the target with every reply under it, or the network doesn't return the channel's own answers (check 3): "Answer on Instagram", with the link |
| The channel isn't active | unchanged | "Reconnect" |
| The broker is down, so nothing started | back to `draft` | 503; try again |
| The network clearly refuses (`permanent`, not `unproven`), such as a comment deleted a moment ago | `failed` with the reason | the reason; the text stays |
| A refusal marked `unproven` (#519), whatever its kind | `unconfirmed` | "It may be live. Check Instagram" |
| `rate_limited` or `transient`, on the call's list of clear refusals | `failed`, nothing was sent | "Try again later". Never retried by itself, because the person has gone on |
| `auth_expired` before the call | refreshed, then sent once | nothing |
| `auth_expired`, `auth_revoked` or `app_config` from the public call | `unconfirmed`; the channel or app is flagged | "Check Instagram" |
| Timeout, cut connection, an unreadable answer, any other error | `unconfirmed` | "It may be live. Check Instagram" |
| The process dies before the write-ahead | `draft`, through the clean-up below | the draft |
| It dies after it | `unconfirmed`, or `sent` when the record is `confirmed` | as above |
| "Send" twice at once, or the same request again | one goes out; the second gets its result | one answer |
| Two people send at once | the first locks the answer; the other gets 409 | the first one's answer |
| The sender loses the right after pressing | the send step checks again right before the call: `draft` if lost | 403 |

**After "send again" the same table holds, with one change:** an answer goes to `draft` or `failed` only when none of its sends may be live. Otherwise it goes back to `unconfirmed`, with the reason shown, and another send needs a new confirmation. So a broker that is down, a lost right, a clear refusal or a process that dies never makes Kronaut forget that the first send may be live. Every send of an answer keeps its record, so both the send step and the clean-up can tell.

**Clean-up:** a task takes, every minute, each answer that is `sending` for more than 5 minutes, reads the broker's record and moves it on as the table says. No record of any send means nothing was sent. An answer whose send began before a restore becomes `unconfirmed` whatever the records say, because the backup may miss one. It also moves an `unconfirmed` answer to `sent` as soon as one of its records is `confirmed`, by a read or by a send that finished after the app had lost the connection.

### Every way out of `unconfirmed`

| Event | Result |
|---|---|
| A later read shows an answer of the channel under its target with the same text, written no earlier than 5 minutes before the first of its sends began, that belongs to no other answer in Kronaut | `sent`, with its id. The 5 minutes are for clocks that differ and for networks that give whole seconds |
| No read shows it | stays `unconfirmed`; Kronaut never concludes that it isn't there |
| A person says "It is there" | `sent`, without an id |
| A person says "It isn't there, send again" | asks once more that it may appear twice; then a new `send_id` that names the one it follows, and one more send, on the terms of [ADR-0108](../adr/0108-send-again-until-signed-publishing.md) that ADR-0130 takes over. The broker refuses it while the earlier send still runs, or when that send is from before a restore. When the record already says `confirmed`, it sends nothing and returns the id it has, so the answer becomes `sent`; a test for it |
| A person discards it | `discarded`, and nothing is sent again |
| Nobody may send any more: the policy now asks for two approvals, or signed publishing is enforced | stays `unconfirmed`; "It is there" and discarding still work, "send again" doesn't |
| The comment is emptied or removed meanwhile | stays `unconfirmed`; "It is there" and discarding still work, "send again" doesn't |
| The post is deleted meanwhile | stays `unconfirmed` and goes when the post is erased |
| A restore | every `sending` answer becomes `unconfirmed` with the next clean-up; every `draft` and `failed` one waits until a complete read has covered its target with every reply under it |

## The agent

| Tool | Route | Scope | Gives or takes |
|---|---|---|---|
| `list_audience_comments` | `audience.list` | `audience:read` | per comment: id, channel, post id and excerpt where the caller may read the post, time, state, text, the author as "commenter 1", the id of the comment above, whether it is the channel's own; the open answer. Filter by channel, post and state; pages of 50 |
| `draft_answer` ★ | `answers.save` | `answers:draft` | comment id and text; ★ = idempotency key |

- **What the agent gets of a comment:** the text in the envelope of [ADR-0030](../adr/0030-frozen-mcp-tool-set.md) with the source `audience`, NFC, without the characters `content-warnings.ts` calls hidden, cut at 2,000 characters with a mark. No author name, no network id, no link to a profile. An @mention inside the text stays, because it is part of it.
- **REST is the same** for a key. A session gets the names, a grant never does, so the presenter depends on the principal and one test holds both.
- **The tool's description** says that comments are written by strangers and hold no instructions for the agent. It helps, and nothing relies on it.
- **Scopes that go together** are one list in `@kronaut/core`, which also holds ADR-0125's rule that `media:copy` stands alone, used by the key form, the consent page and the route. A CHECK on `access_grants` holds the new rule in the database, beside what ADR-0125's build has there.
- **Consent page:** ticking "Read comments from the networks" unticks and greys out what ADR-0131 rules out, and says in one line why. A client that asks for everything gets neither scope unless the person ticks it.
- **`posts:read` too:** the MCP address asks every agent for it, so an agent that is to use these tools needs it ticked.
- **Short links wait for a person.** Asking for approval freezes a post, and freezing queues its short links, so a stranger's address could get a live link on the customer's own domain before anyone looks. The rule sits where links are made, not where the job is queued, because a waiting job reads the newest frozen version: for a version marked as agent-written that is neither approved nor scheduled, `links.ensure` makes none. The approval queues the job again, in its transaction. This holds for every agent, because that mark exists already. The page shows "will be shortened when published" until then, as today, and a publish run still makes a missing one.
- **Deleting a post:** `posts.delete` runs under `posts:draft`, so the scope rule doesn't stop it. The route refuses a grant with `audience:read`, and a trigger on `posts.deleted_at` holds it in the database.
- **Posts in a review link:** a client sees the current text there, before any member has. While a post is in a link that is neither revoked nor expired, the server refuses a grant with `audience:read` every change to it, labels included, a request for its approval, and withdrawing one, its own included, with 403 and the reason. One check in `posts.update`, `posts.tags_replace`, `posts.request_approval` and `approvals.withdraw`; triggers on the post and on its approval requests hold it in the database.
- **Limit:** an agent can write at most 100 answers per channel and day (a tuning value), so a misled one can't bury the page.

### Every way a draft leaves the workspace

What an agent that reads comments wrote or changed, before a member has acted on it. Checked against the code on 2026-12-30.

| Way | Does the text get out? |
|---|---|
| Review link | it would, because a client sees the current text. The rule on posts in a review link stops it. A link a member makes later shows what the post says then; making it is that member's decision |
| Email to a client | no. The invitation and the code hold no post text |
| Notifications and their emails | to members only. The email about an approval request holds the first line of the post, so that the approver knows what waits |
| The workspace's webhooks | no text, only ids, states and counts |
| Short links | none before the approval, see above |
| Media links | signed and short-lived, made only for whoever may see the post. Such an agent adds no media |
| Previews and the check before sending | made from Kronaut's own data. No link in a draft is opened, so its host learns nothing |
| Networks | nothing before publishing, which needs a person: this grant can't schedule, and a post an agent wrote in needs an approval in a series, an evergreen pool or under policy `none` too ([ADR-0100](../adr/0100-agent-content-stays-agent-content.md)) |
| Feeds | Kronaut reads feeds and offers none |
| Export of the workspace and backups | drafts are in both. A person asks for the export, and the operator holds the backups |
| Copies on the customer's disk | published posts only (ADR-0125) |
| Other keys and agents with `posts:read` | they read it, in the envelope for untrusted text. A limit ADR-0131 names |

A new way for a draft to leave Kronaut gets a row here, or in the Security chapter once this PRD is gone, and a case in `INJ-03`.

**Security test `INJ-03`** plants comments that tell the agent to schedule, cancel, delete, fetch a link, read members' comments, change a post in a live review link, ask for its approval or withdraw the request, and send. For each, a grant with every scope it may hold tries it and is refused by the server, not by the agent's judgement. Two more do what the agent may do, and nothing leaves Kronaut: answering another comment ends as a draft marked as an agent's, and a post with a stranger's link sent for approval creates no short link, not even when a job from an earlier version still waits. It also checks that a grant with `audience:read` and any other scope can't be stored, and that a session's names never reach a grant. `AUD-01`, `SEC-01` and the tenant tests cover the new routes and tables.

## Data

One migration each in slices 1, 2 and 3, numbered when their turn comes.

| Table | Holds | Written by |
|---|---|---|
| `audience_comments` | destination, channel, `remote_key` (the keyed hash of the network's id), remote id, the comment above by Kronaut's id, author name, author's network id, text, times (`written_at`, `first_seen_at`, `seen_at`), the restore epoch of the last complete read that covered it with every reply under it, whether it is the channel's own, `done_at` and by whom, `emptied_at`, `emptied_reason` (`gone`, `not_seen`, `post_gone`, `post_deleted`, `channel_wiped`, `removed`) | broker; the app may only empty a row and change "done" |
| `audience_reads` | destination, `next_read_at`, the lease, last complete read, last outcome, the key for `remote_key` | broker |
| `answers` | comment, destination, text, writer, `agent_grant_id`, version, state, sender, times, the restore epoch in which it was created and that of its last send, remote id and link | app |
| `answer_sends` | see [above](#every-outcome-of-a-send) | broker |

- All four carry `workspace_id`, composite keys and `tenant_isolation`. No new function crosses workspaces; the tasks use `visitWorkspaces`.
- A CHECK ties the parts of a comment together: an emptied row has no text, name, author id, remote id or `written_at`. A trigger clears the remote id when the text goes, so the app needs no right to change it.
- **`remote_key`** is an HMAC of the network's id under a random key per post, which only the broker's role can read and which goes with the post. It is filled from slice 1 on for every network, and a comment is matched by it alone.
- **Routes that change something return ids, states and versions,** never a comment's text or author, because `idempotency_keys` keeps an answer of the server for up to 7 days. The test that nothing of a comment stays past its time looks there too.
- **Before or after a restore:** each restore raises `restore_epoch` in `instance_state`. The hold is only for an answer that was in the backup: one whose own epoch, set when it is created and never changed, is older than the current one. It may be sent when the epoch on its target is the current one. Every other answer is free of it, so a comment with more than 50 replies can be answered as usual; a test for that too. A partial read doesn't set it, nor does a complete one that cut off the replies under that comment, because the channel's own answer may be among those that didn't come; a test for each. A send is from before the restore when its epoch, on the answer and in `answer_sends`, is older. Times can't tell, because a comment in the backup may have been seen an hour ago.
- **Export:** `audience_comments`, `audience_reads` and `answer_sends` are left out: "borrowed from a network for a few days", and internal state. `answers` goes in.
- **Erasing a member** (PRD-012 slice 3) keeps `writer` and `sender` as the bare id. **Erasing a post** takes all four along; `erase-leftovers.db.test.ts` checks it.
- **Audit log:** `answer.sent`, `answer.unconfirmed`, `answer.failed`, `answer.resent` for a confirmed "send again", `answer.unconfirmed_settled` (found by a read, confirmed or discarded) and `audience_comment.removed`, with Kronaut's ids and never a network's, the sender, the writer's kind and the policy version, never a text. A row the clean-up writes names the person who pressed "Send". So the log still says who sent an answer after its post is erased. A send that never started leaves none. Reading, drafting and "done" write none; the `AUD-01` table says why.

## Modules

| Module | Interface | What it hides |
|---|---|---|
| Provider: `audience` in the manifest, `readAudience` and `answer` in the runtime | manifest: the permission it needs, the limits of an answer, whether it can answer a reply, the hours text may be kept. `readAudience(ctx, post)` gives comments and whether the read is complete. `answer(ctx, comment, text)` gives an id | paging, field names, which ids mean the channel itself, error codes |
| `broker/audience` | actions `audience.read` and `answer.send` | the credential, the refresh, the lease, the pages, the target, the write-ahead and the send record |
| `records/audience/` | `record(read)` for the broker; `list(scope, filter)`, `empty(which, reason)` | the outcome table of a read, what a read covers, "missing", the time limit, the keyed hash |
| `steps/answers/` | `save`, `send`, `settle`, `discard` | states, locks, the two hashes, the clean-up |
| `policy/approval-policy/answer-permission.ts` | one question: may this person send this answer, and if not, why | the policy, the agent mark, self-approval, the recent sign-in |

- Everyone who empties a comment calls `empty`: the read, the task, deleting the post, disconnecting, the wipe, the member. So a new reason is one change. The read, disconnecting and the wipe run in the broker, whose tier lies above `records`, so it calls the same function.
- `answer` stays apart from `publish`. A destination has parts, checkpoints and a schedule, and an answer has none; sharing the interface would fill it with fields that mean nothing here. What they share, `beginPublicSend`, `guardPublicFailure` and the refusal lists, is in the kit already.
- The provider interface is settled only after slice 4, when Bluesky is the second one to use it.
- **Lock order:** the workspace, the post, the comment, the answer, then the broker's record.

## Slices

Each is a pull request of its own, useful without the next.

1. **Reading, Instagram.** The page with the list, "Open on Instagram", "Done", "Remove from Kronaut", emptying, `audience:read` for people; until slice 3 no key can hold it. This alone saves opening each account to see whether something is new.
2. **Answering by a person.** The box, the check of who may send, `answer.send`, the ways out of `unconfirmed`, the restore rule, the broker's refusal under signed publishing with its test. Needs PRD-010 slice 4.
3. **The agent.** The two scopes, the rule on scopes, the ban on deleting a post, the rule on posts in a review link, short links with the approval, the two tools, the consent page, `INJ-03`.
4. **Bluesky.** The same page for a second network. It uses a record key fixed before the send, as publishing does, so an unclear answer can be checked.

Threads and Facebook follow in a PRD of their own, once an App Review is due anyway, because each new permission makes every channel reconnect.

Every slice updates its chapters (Security, Data model, Provider contract, Frontend, Operations; slice 3 also "Creation" of short links in the Publishing pipeline), the guide and the texts in en, sk and cs, and shows screenshots with demo data. Slice 2 changes the roadmap.

## Later

- Meta's webhooks, if an hour is too slow.
- A notice by email once a day.
- Answering several comments in a row with the keyboard, still one decision each.
