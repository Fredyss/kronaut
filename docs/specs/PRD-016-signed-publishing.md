# PRD-016: Signed publishing

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-24

## Goal

This builds [ADR-0096](../adr/0096-signed-publishing.md) ([#355](https://github.com/Fredyss/kronaut/issues/355)): the broker publishes only what a person signed off with a passkey. A stolen database, a stolen API key, a rogue agent or a fully broken-into app can't publish anything else.

ADR-0096 holds the rules. This plan settles every point under its "What the build spec settles", names what each event leads to, and splits the work into slices. Where the two seem to differ, the ADR wins and this plan is wrong.

When it is done:

- each send is covered by the sign-offs its signed policy asks for, or by a standing sign-off, and the broker checks that itself;
- a person touches their passkey once for up to 100 destinations, which is 100 posts on one channel or 50 on two;
- nothing that gives someone publishing power takes effect sooner than 24 hours after a mail that lets its reader stop it;
- release 1 only reports what it would refuse, and release 2 refuses it.

## Scope

**In:** the signer chain and its passkeys, sign-offs in every flow that schedules or approves, standing sign-offs, the broker's own mail and its public pages, the break-glass commands, `kronaut doctor`, report mode, enforcement.

**Out (non-goals):**

- Signing in. Sign-in passkeys ([ADR-0098](../adr/0098-second-factor-sign-in.md)) are other keys with another purpose.
- What ADR-0096 lists under "What it doesn't cover". Nothing here claims more.
- A sign-off by a reviewer, an agent or the assistant. None of them ever signs.
- Binding a channel connect to a signed statement. See [Connecting a channel](#connecting-a-channel).

## Before the build

| Must be on `main` first | What this plan takes from it |
| --- | --- |
| All six slices of [PRD-010](PRD-010-credential-broker.md) | the broker, `publish.run`, the send record with its `send_id`, `settled_at` and write-ahead transaction, and guarded tables |
| [ADR-0104](../adr/0104-replies-and-comments-can-wait.md)'s server part | the delay in the frozen content and its hash, and "the rest" of a live post |
| [ADR-0106](../adr/0106-team-members-join-by-invite.md)'s build | more than one member, removal, and the step that stops a removed person's posts |
| [ADR-0101](../adr/0101-standing-approval-for-a-sign-in-agent.md)'s build (on `main` for the server) | standing approvals for connected agents |

- Slice 2 also waits for the shared passkey check of ADR-0098's sign-in passkeys, or builds it if that step isn't there yet. One module verifies both kinds; two would drift apart. A sign-off key has its own user handle, never the user id that sign-in passkeys use ([PRD-018](PRD-018-passkeys.md)).
- If one of these lands differently from its plan, the slice that needs it says so in its PR and updates this file first.
- While slices 3 to 5 are open, nothing else works on `apps/server/src/steps/publish/`, `flow/posts/schedule/` or `policy/approval-policy/`.

## Terms

The [Glossary](../../GLOSSARY.md) gains these, each in the slice that builds it:

- **Sign-off:** a person's passkey touch that allows one version of a destination to go out. Kronaut's broker checks it before it publishes. An approval is the decision; the sign-off is the proof of it. Avoid: signature (that is a saved text).
- **Sign-off key:** a passkey that a member uses only for sign-offs in one workspace. Avoid: key alone (that is an API key), sign-in passkey (that opens a session).
- **Main sign-off key:** the owner's sign-off key that the workspace's list of signers starts from. Avoid in user-facing text: root (ADR-0096 and the code).
- **Signing right:** what a member may sign off on one channel: scheduling, approving or both. An owner gives it with a sign-off of their own. Avoid in user-facing text: signer entry (ADR-0096 and the code).
- **Sign-off request:** asking other members to sign a stopped post, or its rest, for a new time. Not an approval request, which starts from a draft.
- **Standing sign-off:** a sign-off given ahead of time for one agent, feed, series or a person's evergreen posts on one channel, with a time window and a daily cap. A standing approval needs one to publish.
- **Waiting change:** a change that gives someone publishing power and takes effect 24 hours after its signing notice arrived.
- **Signing notice:** the mail in which the broker announces such a change or a lost right, with a link that stops a waiting one. Avoid: security notice (the app's mail about a person's account).

Words that already mean something else, and how this plan keeps them apart:

| Word | In this plan |
| --- | --- |
| version | **signed version**: hash, channels, requester and time of a destination (ADR-0096). Not a post version or `post_destinations.version` |
| statement | the exact text a passkey signs. It holds entries of one kind |
| approval | as today: the decision in the app. It stays, and so do approval requests |
| withdraw | end a sign-off, a right, a key or a waiting change. Not a reviewer's or requester's withdrawal of a request |
| held | a destination in `draft` or `blocked` with the reason `signoff_required` |
| part, the rest, re-send | as in PRD-010 and [ADR-0104](../adr/0104-replies-and-comments-can-wait.md) |

## How it works

```text
browser ──> app ──socket──> broker ──> networks
   │                          │  │
   │                          │  └──> its own mail login ──> signing notices, enrolment links
   └── signing host ──────────┘
       (enrol a key, stop a change; the app never serves it)
```

A person's act (schedule, approve, publish now, give a right) takes three steps:

1. **Prepare.** The browser sends the act to the app. The app freezes the content as an approval request does today and calls `signing.prepare`. The broker reads what it needs itself, builds the statement with a new nonce and returns it.
2. **Touch.** The page shows what the statement says, computes the challenge from that same text and asks for the passkey.
3. **Do.** The browser sends the act again, now with the assertion. The app first runs every check that can refuse the act: rights, state, limits, consent, a free queue slot. Only when all pass does it call `signing.accept`, and then it runs the act in its own transaction, as today, with the same checks.

The sign-off comes before the act, so a person who closes the prompt has scheduled nothing. The checks come before the sign-off, because accepting one ends the sign-offs over the version before it for good. A statement names destinations by id, so a new post is saved as a draft first.

### The modules

| Module | Interface | What it hides |
| --- | --- | --- |
| `packages/signing` (new, pure: no database, clock or network) | `statementBytes`, `judgeCover(facts, now)`, `judgeChange(before, after)`, `signedInstant` | canonical JSON, versions, counting, tolerance, windows, caps, which change loosens |
| `broker-steps/cover` | `coverOf(trx, destination, part)` | loading the facts for `judgeCover` and locking them |
| `broker/signing` | six actions, below | passkey checks, nonces, the 24 hours, notices, break-glass requests |
| `broker/signing-host` | two pages | tokens, rate limits, the enrolment ceremony |
| `policy/signing` in the app | `signingState(trx, destinations)`, `signedPolicy(trx)` | reading the broker's tables for screens, lists, the claim and early refusals |

- **One judge.** `judgeCover` is the only place that decides whether a send is covered. The broker calls it to decide; the app calls the same function on the same tables only to show, to refuse earlier or to hold at the claim. The app's answer never lets anything out.
- **One waiting mechanism.** Every change that gives power is a row in `signing_changes`. A key, a right, a policy or a standing sign-off asks that row whether it is in effect. None of them has a clock of its own.
- **Five broker actions for every kind of statement,** so a new kind adds a schema and a rule, not an action. A sixth, `signing.check`, only serves [`doctor`](#running-it):

| Action | Does | Answer |
| --- | --- | --- |
| `signing.prepare` | builds a statement for an act and stores its nonce | the statement, the key ids that may sign it, an expiry |
| `signing.accept` | checks the assertion and applies the statement | accepted, with what applies now and what waits until when; or refused with a reason |
| `signing.withdraw` | ends sign-offs, a right, a key or a waiting change | what ended |
| `signing.mail_link` | mails an enrolment link to a member's address in effect | sent, or why not; never the link |
| `signing.upkeep` | sends due notices, ends what has run out, deletes what is no longer needed | counts |
| `signing.check` | shows a one-time value on the signing host and, when asked, sends a test mail | the value, mail host and user name, what the mail server said |

`signing.withdraw` needs no sign-off. The app authorizes the person first, as for any act.

**The app may say no, never yes.** The broker reads the app's tables for what is about to be sent and for anything that stops it: a cancel, a revoked key, an ended connection. It never takes from them that something is allowed.

### Every act that withdraws

A "no" in the app's tables can be taken back there, so it isn't enough. Each of these acts also calls `signing.withdraw`, and what it ended never counts again. **The call names the ids it ends.** The act reads them from the broker's tables in its own transaction and stores them with the job, so a repeat can never reach a sign-off that was given later:

| Act | What ends in the broker |
| --- | --- |
| A post or destination is canceled, unscheduled, deleted or edited | every sign-off the destinations concerned have at that moment |
| An approval request is rejected, withdrawn or voided | the sign-offs given for it |
| A deciding review link is revoked | the member's sign-offs given for it, on versions that don't have enough yet |
| An API key is revoked, or a connection ends for any reason | every standing sign-off of that agent |
| A standing approval is revoked | its standing sign-off and a waiting renewal |
| A feed or series is stopped by a person or by a removal | its standing sign-off and a waiting renewal. A pause keeps them |
| An evergreen post is stopped | nothing while the person has others on that channel, because they share one standing sign-off; the post only leaves the pool. With the last one, or when the person is removed, the standing sign-off and a waiting renewal end |
| A sign-off was accepted, but its act then failed | that sign-off, named by its nonce |

| Event | Outcome |
| --- | --- |
| Moving a post, within the tolerance or not | no withdrawal; the time decides which sign-offs count |
| The broker is down, or the answer is lost | the act stands. A job that was queued in the act's own transaction repeats the call until it is answered. Until then the app's row stops the send |
| The same withdrawal twice | the second changes nothing |
| A repeat arrives after someone signed the destination again | the new sign-off isn't among its ids and stands |
| A sign-off is accepted while the withdrawing act runs | the act it belongs to then finds the destination changed and fails, and its sign-off is withdrawn like any whose act fails |
| The send has already started | that part goes out; the parts after it don't |
| The app is broken into and drops the call | the limit ADR-0096 names; the notice link and the break-glass command bypass the app |

## What is signed

A statement has a kind, a format version, the workspace, the signer, the nonce and 1 to 100 entries of its kind. All entries are accepted or none. In a `publish` statement an entry is one destination, so a post on three channels takes three. **All destinations of a post that one act covers stand in the same statement,** so closing the second prompt never leaves half a post signed. A post on more than 100 channels can't be signed; the composer says so.

| Kind | Entry | Signed by |
| --- | --- | --- |
| `publish` | one destination, with the fields of ADR-0096, plus `from` (below) | a member with the right on that channel |
| `standing` | subject, channel, window, time zone, daily cap; for an agent also its sponsor and the date it expires | see [Who may sign one](#who-may-sign-one) |
| `signer` | one member's rights, owner or not, address | an owner |
| `key` | a received public key and its member | an owner for a first key, otherwise the member |
| `policy` | the workspace policy with the brand and shortener of each channel, or one brand's policy | an owner |
| `root` | the owner, the received key, the address, the first policies | the new key itself for a workspace's first one, otherwise the old main key |

- **`from`** is left out for a normal send. It is `{position, sendId}` when a person sends again or sends the rest: the first part it allows, and the `send_id` of that part's open send, or null if nothing was sent for it.
- **An address is signed as a salted hash.** The broker keeps the address and the salt beside the statement. When a person is erased, both are deleted, and a statement that also names others still verifies.
- **The page renders the statement itself,** not the data it asked for. So a stale list on the screen can't differ from what is signed. A broken-into app still can (ADR-0096).
- **Several standing approvals at once:** one touch may sign one entry per channel, as ADR-0101 left open. Each is a standing sign-off of its own.

### Every outcome of a sign-off

| Event | Outcome |
| --- | --- |
| The person closes the prompt | nothing changed; the nonce runs out after 5 minutes |
| The nonce is older than 5 minutes, unknown or of another workspace | refused `expired`; the page prepares again |
| The answer to the act is lost, and the browser sends the same act and assertion again | the broker returns what it recorded for that nonce, and the act runs or replays under its idempotency key. If that sign-off has ended meanwhile, the answer is refused `ended`, and the page prepares again |
| The answer of `signing.accept` is lost (`unknown`) | the act doesn't run. The app asks once more with the same nonce and goes on with that answer. If there is none, it says that the post needs a new sign-off, as when an act fails |
| The same nonce comes with another assertion | refused `used` |
| The content, channels, requester or time changed between prepare and accept | refused `changed`; the page shows the new state |
| The act would be refused | the app says so before it calls `signing.accept`; the earlier sign-offs stand |
| The act fails after the sign-off was accepted: a change in that very moment, or a crash | the new sign-off is withdrawn, and the app says why. For that the app commits a job with the nonce before it calls `signing.accept`. The job runs after a minute and withdraws whatever that nonce brought, unless the act was committed. The act's own transaction removes the job, and an act that finds it already run fails. So a crash leaves no sign-off behind. The earlier ones don't come back, since nothing the app says may revive them. A post that was already scheduled keeps its old time, shows "needs a new sign-off" there and under Needs action, and the page asks at once for a touch over the time it still has |
| The key is waiting, withdrawn, retired, or belongs to another member | refused `key_not_valid` |
| Wrong origin, `crossOrigin`, RP ID or challenge, or no user verification | refused `assertion_invalid` |
| The member lacks the right on one of the channels | the whole statement is refused `right_missing`, naming the channels |
| More than 100 destinations | the page splits them, each post whole, and says how many touches come |
| A post in the statement changed meanwhile | the whole statement is refused; the page takes that post out and prepares again |
| The browser or device has no passkey for this workspace | the page says so and links to enrolment |
| The broker is down | 503 `unavailable`; nothing changed |
| Two people sign the same version at once | both count |
| Two people sign different versions at once | the one accepted later stands (ADR-0096); the other is told that theirs ended |

## When a send is covered

`judgeCover` runs when a run starts and again inside PRD-010's write-ahead transaction, as one more condition next to "the record is `ready`". There it locks the sign-offs, keys and rights it used against a change. A withdrawal changes the same rows. So either the send had already started, or it doesn't start.

### Time

One function in `packages/signing`, `signedInstant(local, zone, offset)`, turns a wall time into an instant. The app and the broker both use it.

| Case | Rule |
| --- | --- |
| The wall time exists once | that instant; the offset plays no part |
| It exists twice | the one with the signed offset. If neither has it any more, the earlier |
| It doesn't exist (a gap) | moved forward by the length of the gap, as today |
| The zone is unknown to the broker's tzdata | not covered |

- **Do two times match?** They have the same zone, and their instants differ by at most the tolerance. Today's check compares wall times, in `slot.ts` and in the constraint `ck_dest_schedule_binding`. Both change to this one, so app, database and broker agree across a clock change. For the constraint, `post_destinations` gains the approved instant and offset beside today's `approved_scheduled_local` and `approved_scheduled_tz`. The act that binds an approval fills them with `signedInstant`.
- **After a tzdata update** the app's `tz_recompute` uses the same function, with the offset the destination had. It works out the approved instant again in the same update, so the constraint compares two times under one tzdata. A claim that meets a destination with an old `tzdb_version` recomputes that one first. App and broker run the same image, so they have the same tzdata once both restarted.

| What is sent | Covered from | Covered until |
| --- | --- | --- |
| The main post | the signed time − tolerance − 60 seconds | the signed time + tolerance + 6 hours |
| The main post, signed `unbound` | any time | any time; the app's own deadline applies |
| The main post under a standing sign-off | the planned time − 60 seconds, when the planned time lies in the window | the planned time + 6 hours |
| A later part before the first delay | when the part before it is confirmed | no end once the main post is live (ADR-0104) |
| A part from the first delay on | its due time, from the broker's own `settled_at` of the part before (ADR-0104) | its due time + 6 hours |
| The first part of a rest that is sent later | the time of the sign-off with `from`. Without one, the due time the destination holds (`dueTimeOf` in `@kronaut/core`), when it lies in the signed slot or the standing window | that time + 6 hours. The time itself is at most 7 days after the main post went live (ADR-0104) |

- Six hours is today's deadline, `PUBLISH_DEADLINE_MS`. The tolerance is added so that a post moved within it keeps its full six hours.
- A part without an end is still sent once at most, in its order, with the signed text.
- 60 seconds is the allowance for clocks that differ. The broker uses its own clock for every row.

### Which sign-offs count

This is for a post that goes out from its start. A sign-off with `from` has [its own rules](#sending-again-and-sending-the-rest) and takes no part here.

1. Take the sign-off accepted last for this destination. Its hash, channels, requester and time are the **current signed version**.
2. An older one belongs to the same version when its hash and requester are the same, its channels include all channels of the newest, and its time matches within the tolerance or one of the two is `unbound`. Every other older one ended when the newest was accepted, for good.
3. Each one that is left must match the destination as it is now: content hash recomputed by the broker, post, channel, no channel added, and time.
4. Count distinct members, against the policy.

- **Which policy:** for each field the stricter of two: the signed policy in effect now, and the one in effect when the newest sign-off was accepted. Tightening therefore works at once, and loosening approves nothing by itself (ADR-0042). A new sign-off always brings the policy of its day.
- **Once the main post is live and a person approved it,** the parts after it are judged by the policy that covered it, which its send record names. ADR-0104 lets a waiting part go out when the rules get stricter, if a person approved it. The broker reads that from what was signed: the policy then was `required`, or the requester is a key, or an agent wrote the text, so whoever signed had the right to approve. In every other case the policy in effect now counts for each part, as that ADR says too: under a standing sign-off, and where someone only signed what they scheduled themselves.
- **Tolerance** follows the same rule, for each sign-off on its own: the smaller of the value then and now. This answers how a tightened tolerance applies: at once. A post that was moved further than the new tolerance is held.
- **Rights are judged when the sign-off is accepted, and again until the version has enough.** Once it has, a signer who loses a right or leaves doesn't undo it: a finished approval stands (ADR-0104, ADR-0106). While it still lacks some, losing the right on one of its channels ends that member's sign-off for good, as it ends their vote. A sign-off from a **revoked** key does end ([Keys](#keys-and-rights)).
- **Self-approval:** for agent-written content and for a key's sponsor, the requester's own sign-off counts only where both policies allow it. A person who schedules their own post under `none` may always sign it.

### When a sign-off is used up

Nothing marks a sign-off as spent. The send record of PRD-010 says what may still go out, one row per part:

| Record of the part | May the sign-offs that covered the first send be used? |
| --- | --- |
| `ready`: never sent, or clearly refused | yes, also for each retry and the next worker, within the times above |
| `confirmed` | never; it is live |
| `open` | no. Only a sign-off whose `from` names exactly this `send_id` |

The send record must therefore outlive the sign-offs. PRD-010 deletes a record 180 days after the last send. From slice 3 on, `workspace.tidy` keeps it while a sign-off for that destination could still cover a send, and deletes the two together. An `unbound` sign-off has no end of its own, so it ends 180 days after its destination is gone.

### Sending again and sending the rest

A person signs a statement with `from`. A key needs none where the sign-offs it relies on still stand.

| Case | Sign-offs needed |
| --- | --- |
| The main post may be live (`open`), and a person sends it again | as many as the policy asks, each naming that `send_id` and the same time |
| The main post is live under sign-offs that still stand, and a person sends the rest | one, by a member who may schedule there. When a person approved the post, that holds even if the rules got stricter since, because the others already allowed this text (ADR-0104) |
| The same, but nobody approved it (policy `none`, signed by whoever scheduled it), and the rules got stricter since | as many as the policy in effect now asks |
| The same, but a sign-off that covered the main post was withdrawn since | as many as the policy in effect now asks |
| The main post went out under a standing sign-off alone | a person can't send the rest (ADR-0104): the key does, or it is canceled |
| A key sends the rest of a post that a person approved, at a time in the approved slot, and no part is `open` | none; the first sign-offs still cover it |
| A key sends the rest under a standing sign-off that still holds | none (ADR-0085) |
| A part of the rest may be live | a person, as in the rows above; `from` names that part and its `send_id` |
| The rest would go out more than 7 days after the main post | nobody can; it is canceled (ADR-0104) |

- **How they count:** the hash, post, channel and requester must match as always. All counted ones carry the same `from` and the same time, and are compared only with each other. They cover the parts from `position` on and leave the sign-offs of the parts before alone.
- **The time** in them is compared with the due time of the first part to go, not with the planned time. So a `blocked` destination keeps its planned time (ADR-0085), however long past.
- **A new one with `from`** ends an earlier one for the same destination that has another time, part or `send_id`.

**When more than one person must sign,** the post has already left draft, so it can't get an approval request (ADR-0085). ADR-0096 makes new sign-offs the way out, and the app needs a place to collect them, the **sign-off request**:

| Event | Outcome |
| --- | --- |
| A member who may schedule asks to send a stopped post again, or its rest, at a time they pick | if their own touch is enough, it is scheduled. Otherwise a request opens, with their touch in it if it counts |
| Who is asked | everyone who may approve on that channel, in the same inbox as approvals, with the text, the time and what may already be live |
| Enough have signed | the destination is scheduled for that time. For the app and its database guard, the finished request takes the place of an approval |
| "Now" was picked, and others must sign | not offered; they pick a time |
| The time comes and sign-offs are missing | the request ends, the sign-offs with it, and the post stays stopped. Someone asks again |
| Someone declines, or the asker takes it back | the same |
| The asker is removed or loses the right | the same |
| A second request for the same destination | replaces the first |
| The post is canceled, or marked published | the request ends |
| A key or agent asks | 403; a person has to |

- **ADR-0108 ends with release 2.** In release 1 a re-send works as today, with `resend_send_id`, and a sign-off is asked beside it. From slice 6 on nothing reads that column, and a later release drops it.

### "Publish now"

`signing.prepare` puts the broker's present time, to the second and in the post's zone, into the entry as its scheduled time. The act then schedules the destination for exactly that time. The act takes that time from the accepted statement and skips the check that a time isn't in the past. Nothing in the statement or in `judgeCover` is special for it. The person has 5 minutes to touch, and the 6 hours start at the signed time.

An approved post whose approval left the time open needs no touch from whoever publishes it now.

### A queued post

Today the next free slot is picked inside the act's own transaction, which would now run after the touch. So `signing.prepare` gets the slots the app would take, and the entry names them. The act takes the slots from the accepted statement and never picks others.

| Event | Outcome |
| --- | --- |
| A slot is taken while the person touches | the app sees it before it calls `signing.accept` and refuses `changed`; the page shows the next free slot and prepares again |
| It is taken between that check and the act | the act fails, as in [Every outcome of a sign-off](#every-outcome-of-a-sign-off) |
| Several posts are queued at once | their slots are picked together, and one that is taken refuses that statement only |
| The timetable changes meanwhile | the same, when it no longer has the slot |
| An approved post whose approval left the time open is queued | no touch; the slot is picked in the act as today |
| A key queues a post, or a feed or evergreen post runs | the same; a slot under a standing sign-off needs no touch |

### Consent (ADR-0087)

- The choices are part of the entry. Under several approvers each picks by hand.
- The broker sends the choices of the **newest** counted sign-off, as ADR-0087 has it. It never reads `destination_consents`.
- Choices aren't part of the signed version. Sign-offs with different choices count together, and the approval screen shows the last approver which choices will be sent.
- A sign-off accepted before the last `permanent` refusal of that destination no longer counts, so the person chooses again.
- The broker parses the choices with the manifest's `consentSettings`. If they no longer fit, the send isn't covered.

### Every outcome at publishing

The first row that fits counts.

| `judgeCover` says | What happens in release 2 |
| --- | --- |
| covered | sent |
| the part may be live (`open`) and the sign-offs that name its `send_id` are missing or too few | nothing is sent, and PRD-010's tables decide as without sign-offs: `verifying`, so the network is asked first. `unconfirmed` only when the record holds a `refusal`, or when the check stays unclear until its window ends |
| no sign-off, or too few | held |
| content, channels, requester or time differ from the signed version | held |
| too early | `retry_wait` with the reason `signoff_recheck` until the time the broker names, not counted. The sign-off isn't missing, only not due |
| too late | held. The app checks its own deadline first, so a late post normally fails with `late_window_exceeded` as today |
| a consent is missing or stale | held |
| the standing sign-off is still in its 24 hours | held; the notice names the hour it starts |
| the standing sign-off ended, or a condition of it fails | held |
| the daily cap is reached | held |
| the broker can't read what it needs to judge | nothing is sent; `retry_wait` with the reason `signoff_recheck`, not counted |

**Held** means `draft` with the reason `signoff_required`, or `blocked` with the same reason once the main post is live. The person who scheduled it, or the sponsor of the agent that did, is notified, and so are the owners.

**How a destination gets there in release 2.** No state and no transition is added, so [ADR-0007](../adr/0007-eleven-destination-states.md) stands:

1. **At the claim,** as ADR-0096 says, the app runs `judgeCover` itself. A destination whose row above says "held" goes from `scheduled` or `retry_wait` to `draft`, or to `blocked`, and the broker isn't asked. That is the normal way. Every other answer goes on to the broker.
2. **In `publish.run`** the broker judges again, and only this answer lets anything out. It can still say no: a withdrawal came in between, another post took the last place under the cap, or the app's answer was wrong. It then writes the refusal into the send record. A destination whose main post is live goes from `publishing` to `blocked`. Any other goes to `retry_wait` with `signoff_recheck`, due at once and not counted, because `publishing` has no way back to `draft`.
3. **The next claim** finds that refusal and holds the destination in `draft`, whatever its own judgement says. So a disagreement never goes round in circles. The refusal counts until the destination is scheduled anew.

- The app's own checks run before the broker is asked, so `approval_voided` and `policy_denied` keep their meaning. `signoff_required` only ever comes from `judgeCover`.
- Releasing a held destination from `draft` is scheduling it again, with a new time and the sign-offs over it. Up to 100 go in one touch per member.

## Who touches, and when

**In release 1 a sign-off is asked for, never required.** Every act goes through as today for whoever has no key yet, closes the prompt, meets a refusal or finds the broker down. The app says what release 2 would do with that post. "Nothing changed" and every refusal in this plan's tables is what an act without a valid sign-off gets from slice 6 on. What is already strict in release 1 is a change to the chain itself: nothing gets power without its touch and its 24 hours.

| Act | Who touches |
| --- | --- |
| A person schedules, queues, moves or imports posts, policy `none` | that person, once per 100 destinations |
| The same, when the policy asks for approval | each approver, when approving. The person who schedules touches nothing if the approved time still matches |
| A post is moved within the tolerance | nobody |
| A post is moved further, or edited | as for a new schedule or approval. With the default tolerance of 0 that is every move |
| An agent's post is approved | the approver, with the right to approve |
| An agent schedules under a standing approval | nobody; the standing sign-off covers it |
| A key schedules a post that a person approved | nobody, when the time matches or was left open |
| A deciding review link is made, or posts are added by an update | the member who makes it, for all its posts (ADR-0090) |
| A post of such a link is edited | that member again. Until then the link and the app say that the client's approval releases nothing (from slice 6 on) |
| A feed, series or evergreen post runs | nobody; see below |
| A person publishes by hand from a reminder and marks it published | nobody; the broker sends nothing |

- **In a session only.** The field `signoff` on these routes gets 403 from a key or connected agent, and MCP tools don't offer it.
- **A key's schedule is refused early, from slice 6 on.** Until then it is scheduled as today, and the answer carries the same code as a warning. Where the app sees that no sign-off covers it, it answers 422 `signoff_required`, or `signoff_waiting` with the hour the standing sign-off starts. The agent can report that instead of finding a held post later.
- **An import** first makes all posts as drafts, all or none as today, and then signs and schedules them in batches. Closing the prompt halfway leaves the rest as drafts, and the page says how many of each there are.
- **A calendar drag** asks for the touch when it is dropped. Closing the prompt puts the post back.
- **Two factors of time stay:** approving still needs a sign-in from the last 12 hours, and settings one from the last 10 minutes (ADR-0098). A sign-off replaces neither.

## Standing sign-offs

### Who may sign one

| Subject | Signed by | Covers |
| --- | --- | --- |
| **Agent:** one API key or one connection | the person who grants the standing approval, with the right to approve there. The agent's sponsor only where self-approval is allowed | what that agent schedules on the channel |
| **Feed** | its owner | the posts of that feed |
| **Series** | its owner, when a person | each repeat |
| **Evergreen** | the person who owns the evergreen posts, one for all of theirs on the channel | their copies |

- A series or evergreen post owned by an API key has no standing sign-off of its own. It goes out under the key's standing approval, or each copy is approved.
- **The owner is the requester** of what their feed, series or evergreen posts make. Under `none` the right to schedule is enough. Under `required` ADR-0084's conditions hold: at most one approval asked, self-approval allowed, and the right to approve.
- **The app asks more than the broker here, as today:** under `required`, and for any agent-written copy, a feed, series or evergreen post still opens an approval request, and the approver's sign-off covers it. So the app offers a standing sign-off for these three only where the policy is `none`.
- Starting or resuming one of them asks for the touch. It makes drafts and shows "starts publishing on …" until the 24 hours are over. From slice 6 on, posts planned for that time are not scheduled; the feed keeps them as drafts, and a series or evergreen slot is skipped. In release 1 they go out as today, and the page only shows from when they would.
- **Changing the owner** of a feed (whoever saves it last) needs a new standing sign-off, so the save asks for it.
- None on a channel whose network needs consent or that Kronaut can't publish to by itself. The existing `manualOnly` and `noRepeats` rules stay.

### How ADR-0084's conditions are checked

| Condition | Where the broker takes it from |
| --- | --- |
| The standing approval isn't revoked | its own withdrawal, and the app's row if that says revoked |
| The agent isn't revoked, ended or expired | the expiry in the signed entry, and the app's rows if they say so |
| The sponsor may still schedule | the sponsor's signing right on the channel, now |
| Whoever granted it still qualifies | their signing right on the channel, now |
| At most one approval asked, self-approval if granter and sponsor are the same person | the signed policy, now |
| The planned time is in the window | the destination's time, which the broker's clock bounds (see [Time](#time)) |
| The cap holds | the broker's own count |

**When its signer loses a right:** the standing sign-off covers nothing from that moment, on that channel. If an owner gives the right back, it covers again until its window ends, as a standing approval does today. When the signer is **removed**, or the key that signed it is **revoked**, it ends for good.

### The daily cap

- The broker counts the main posts whose send record is `open` or `confirmed` for that subject, channel and day. It does so in the write-ahead transaction, one after the other for each subject and channel. So there is no second list to keep right.
- The day is that of the **planned** time, in the zone the entry names. Because a planned time covers only the next 6 hours, a broken-into app can shift a post by one day at most and never gets more than the caps of the days involved.
- A post counts once, however many parts it has. A clear refusal frees its place, because the record is `ready` again. One that is unclear, live or canceled after it went out keeps it.
- The app keeps its own count of what is **scheduled**, and that one is never lower. So an honest app is never surprised. It uses the zone of the entry from slice 4 on, also when the workspace's zone changes later.

### Renewing one

A window ends at most 90 days after the touch, and a new one waits 24 hours. So a renewal is signed ahead:

- **A renewal** has the same subject, channel, zone and cap. Its window starts exactly when the current one ends, and ends at most 90 days after the renewal was signed.
- **Still one at a time** (ADR-0084): the two windows never overlap, so no planned time has two.
- **The count of a day** goes over both, so the day of the change has one cap.
- **Another cap or window** is no renewal. As ADR-0084 says, a person revokes and grants a new one, and it waits its 24 hours.
- The granter, the owner and the sponsor are reminded 14 and 3 days before the end. Without a renewal, posts planned after it are refused when scheduled.

| Event | Outcome |
| --- | --- |
| The renewal's notice arrives less than 24 hours before the end, or never | posts planned before it takes effect are held; the current one runs to its end |
| The current one is revoked | the renewal ends too. A revoke is a brake |
| The renewal is withdrawn | the current one runs to its end |
| A second renewal is signed | it replaces the first, and its 24 hours start anew |

## Keys and rights

Everything a workspace trusts starts from its root. The signer chain belongs to one workspace, so a person who signs in three workspaces has three sign-off keys, each named after its workspace.

### Enrolling a key

1. An owner signs the member's rights and address. A member without a key can't sign anything yet.
2. The member, or an owner for them, asks for a link. The broker mails it to the address in effect. The app never sees it.
3. The page on the signing host names the workspace, and the member creates a passkey there. The page then shows a short code from the key's fingerprint.
4. The app shows the same code to whoever has to sign: an owner for a first key, the member themselves for a further one. The owner compares it with the member.
5. After that touch the key waits 24 hours behind its notices.

A link works once and for 24 hours. The received key must be signed within the same 24 hours.

| Event | Outcome |
| --- | --- |
| The link is opened by a mail scanner | nothing; only the button on the page starts the ceremony |
| The link is used, expired or replaced by a newer one | the page says so and how to get another |
| The person cancels the passkey prompt | the link stays usable |
| The answer of the page is lost after the key was stored | the link is used; the key is received, and the app shows it |
| The person opens the link on a device without passkeys | the page says what is needed; the link stays usable |
| The address changes before the key is signed | the received key is void |
| Nobody signs the received key in time | it is deleted; ask for a new link |
| An owner signs a key that wasn't received, or was used before | refused |
| Two keys are received for a member without one | the owner signs one, and the broker deletes the other: only the member's own key may sign a second, and by the time the first is in effect the other would have run out. The page tells the member to add it then |
| Mail is down | the app says that the link wasn't sent |
| A link is asked for again and again | at most 5 a day for a member; each new one ends the older |

### Every change to the chain

"Waits" means 24 hours behind a notice.

| Event | Signed by | When | Outcome |
| --- | --- | --- | --- |
| First root of a workspace | the new key itself | at once | trusted on first use. Its fingerprint is mailed and shown. The policies in the same statement apply too |
| Two owners set up the first root at once | each | – | the first one accepted wins; the other is told and becomes a signer like any member |
| A new root | the old main key | waits | the old key becomes an ordinary key of its member. If the RP ID is new, every old key is retired (ADR-0096) |
| Rights on channels, more or fewer | an owner | at once | cancels the member's waiting entries, and says so. Fewer: also ends their sign-offs on versions that still lack some |
| Someone becomes an owner | an owner | waits; the rest of the entry applies at once | – |
| An owner becomes an ordinary member | another owner | at once | a notice to every owner and the person. Their keys and rights stay |
| The holder of the main key is to become an ordinary member | – | – | refused; sign a new root first, or use the break-glass command |
| The last owner is to go | – | – | refused, as the app does (ADR-0106, ADR-0107) |
| A new address | an owner | waits | both addresses are warned; received keys are void |
| A member's first key | an owner | waits | – |
| A further key | the member | waits | – |
| A member who isn't an owner is removed, or leaves | nobody | at once | their rights end, their keys are retired and their waiting changes withdrawn; standing sign-offs they signed end. Sign-offs on versions that already had enough stand; on versions still short of the number they end (ADR-0106) |
| An owner is removed | another owner | at once | the same, and they stop being an owner. A notice to every owner and the person |
| An owner leaves by themselves | nobody | at once | the same, but **they stay listed as an owner** until another owner signs that away, which the app asks for at once. Until then they get the notices and can stop a change, and sign nothing |
| A person is erased | nobody | at once | as when they leave, in every workspace, closed ones included. The broker also deletes their address and salt. An owner stays listed, now without an address |
| The holder of the main key is removed, leaves or is erased | nobody | at once | as above, but the main key stays in the chain, **suspended**: the broker records that when it takes the withdrawal, and only a new root ends it. They stay listed as an owner even when another owner removed them, until `signing withdraw` or a new root takes them off the list. Other owners' keys keep working; a new root needs `reroot`. The page says so first and offers to move the main key, which takes 24 hours |
| Someone who was removed or left is added again | an owner | as a new member | nothing comes back. The address is the last one in effect until a new one has waited. Someone still listed as an owner gets no owner power back with it: they have no key that signs, and a suspended main key stays suspended. A new key and an owner entry are signed by another owner and wait |
| Stricter policy | an owner | at once | cancels waiting changes to the same policy |
| Looser policy, or a new or changed shortener | an owner | waits, in the order accepted | – |
| A channel moves to another brand | an owner | at once if no field gets looser, otherwise waits | – |

**Why a gone owner stays listed.** ADR-0096 lets only another owner's touch take an owner away, so that a broken-into app can't silence those who would be warned. The same holds here: an app that lies about someone leaving or being erased takes no owner off the list, and a change still needs a notice that reached an owner who didn't sign it. If the only other owner is gone, changes wait until the one who is left signs them away, which applies at once. If that other owner held the main key, `signing withdraw` takes them off the list at once.

**Erasing a person (PRD-012) isn't refused** because of the chain, not even for the holder of the main key. It is the person's right, and the outcome above is safe. Its preview names the workspaces whose main key they hold. `erase_person` queues one job for each workspace in its own transaction, also from the command line. The job calls `signing.withdraw`, so the address goes as soon as the broker answers. Until then the missing membership already stops every key of theirs. Public keys and signed statements stay under the bare id, as their other decisions do.

**Revoking a key** needs no sign-off, only the member or an owner in a session:

| What the key signed | After it is revoked |
| --- | --- |
| Publish sign-offs whose post hasn't gone out | end. Another sign-off of the same member over the same version keeps counting |
| The rest of a post that is partly live | ends too; the parts that are due are held |
| Standing sign-offs | end |
| Waiting changes of any kind | withdrawn |
| Rights, keys and policies already in effect | stay. Otherwise one lost phone would dissolve the workspace |

- So the revoke screen asks **"Lost or replaced?"**. For a replaced one it first offers to sign the scheduled posts again with another key. For a lost one it lists what an owner should look at: the rights, keys and policies this key signed in the last 90 days.
- **The main key** can't be revoked alone. Its holder signs a new root with it, and then revokes it. If it is lost, only the break-glass command helps.
- **The last key of a member:** when it is revoked, the broker tells the member and the owners.
- **Every key lost:** the lost keys are revoked first, the broker mails a new link, and an owner signs the new key. For the root's holder: the break-glass command.

### Notices and the 24 hours

**When does a notice count as arrived?** When the broker's mail server accepted it for an address that was **confirmed**. An address is confirmed once someone used a link the broker mailed to it: enrolling a key does that, and every notice carries a "This reached me" button. So a typing mistake never starts the clock. A mailbox that dies later without refusing mail isn't noticed; that is the limit of mail.

**Whose notice starts the clock?** Any one owner's who didn't sign the change, or the signer's own if there is no other owner, at the address in effect when the broker accepted the change. The other mails are sent all the same.

| Event | Outcome |
| --- | --- |
| Accepted for a counting owner at a confirmed address | the 24 hours start |
| Accepted, but the address isn't confirmed yet | the clock starts when its owner confirms it, never from the delivery |
| The mail server fails for now | sent again after 1, 2, 4 … up to 60 minutes. The clock doesn't run |
| It refuses the address for good | that address no longer counts as confirmed; the others are still tried |
| No counting owner reached within 7 days | the change ends as "could not be announced", and its signer is told in the app |
| Two owners, and the other's mailbox is dead | the change never starts. The way out: remove that owner, which applies at once, or the break-glass command |
| The other owner was erased, so no address is left | the same way out. `signing withdraw` if they held the main key |
| A solo owner whose own mailbox is dead | no change that gives power starts, a new address included. The way out: the break-glass command, which sets an address |
| An owner who was reached stops being an owner during the 24 hours | the clock goes on; the owners who are left are told what is waiting |
| Someone presses the link and confirms | the change is withdrawn; its signer and the owners are told |
| The link is opened but not confirmed | nothing |
| The link is used after the change took effect | the page says so and names what can still be done: revoke in the app, or the break-glass command |
| Two people confirm at once | the second sees that it was already stopped |
| The broker is down for a while | the clock runs on, as it is a stored time. Notices not yet sent wait |
| A notice that doesn't count can't be sent, to the person named or the old address | it is tried for 7 days; the clock of the change doesn't wait for it |
| A change that applies at once can't be announced | it applies all the same; the mail is tried for 7 days |
| A backup is restored | the chain is as the backup held it (ADR-0096). Changes that were waiting are announced again, and their 24 hours start anew |

**Who sends them.** The broker sends a notice within the action that causes it. It repeats failed ones on a timer of its own while it runs, and sends whatever is due in a workspace before any decision there. After a restart it learns of a workspace's open notices from the next action in it; the app's job calls `signing.upkeep` for each, and any send does the same. A broken-into app can hold back repeats after a restart, but no change starts without a counting notice.

**Where a person sees it:** Settings → Signing lists every waiting change with its state: "being announced", "starts on Friday at 14:20", "could not be announced". `kronaut doctor` reports owners without a confirmed address, refused addresses and changes that can't start.

### The break-glass commands

`kronaut signing reroot`, `signing add-owner` and `signing withdraw` write a request with the database owner login. They run in the `cli` container, which needs only the database for them, and work when the app can't be trusted or no owner can sign.

- **`break_glass_requests` is a tenant table.** Only the owner login writes it. The app has no right on it at all, and the broker may only read it. The broker notes in its own table which requests it took.
- **Nobody can hold a request back.** The broker reads a workspace's open requests before each decision in that workspace: a send, an accepted statement, a link. The command also wakes the broker directly through the database (`NOTIFY` with the workspace's id). It repeats that every few seconds until the broker took the request, and `kronaut signing status` does the same later. So a withdrawal is in force before the next send, even while the app is broken into.
- **A request that gives power always names an address,** and its clock starts with the notice to that address, which counts as confirmed once the enrolment link sent there was used. The owners at the addresses in effect are warned at once as well.

| Event | Outcome |
| --- | --- |
| `reroot` | the link goes to the named address; the new key becomes the main key 24 hours after its notice. Until then the old chain works |
| `reroot` because the domain changed | the same; the old keys are retired when it takes effect |
| `reroot` while an earlier one waits | the newer one replaces it |
| `withdraw` of a key, a right, a standing sign-off or a waiting change | at once, without a mail having to arrive |
| `withdraw` of a listed owner who is no longer a member, the holder of the main key included | at once: they are off the list, get no more notices, and the links they already have stop nothing. The way out when someone who left keeps stopping changes, a `reroot` included. Refused for the last listed owner; there `reroot` or `add-owner` comes first |
| `withdraw` of the main key | at once. Other owners' keys keep working; a new root needs `reroot` |
| `add-owner` for someone new, or for a member | sets owner, every right and the address, and mails the link. The key that arrives through it needs no touch: the request names it. Rights, address and key take effect together, 24 hours after the notice |
| `add-owner` for a member who still has keys or waiting changes | those keys are revoked and the changes withdrawn at once, since the command is for someone who lost them |
| `add-owner` changes the address | this doesn't void the key its own link brings |
| Someone asks in the app for a link for the same member | refused while a break-glass link is open; it never replaces one |
| `add-owner` twice for one member | the newer one replaces the older |
| The broker is down | the request stays. The command waits for ten minutes, then says how to go on |
| The request names an unknown member or key | refused by the command |
| The new key isn't enrolled in time | the request ends; run it again |

## Policy and rights in the app

- **One policy is in effect.** From release 1 on, `policy-store.ts` reads the signed policy when the workspace has a root, and today's table otherwise. No code compares the two.
- **Setting it up changes no rule.** The first signed policy repeats today's values, with "an approval may leave the time open" switched on, because it may today.
- **An admin may still propose** a policy or a right, as `policy:write` and ADR-0106 allow. It shows as "waiting for an owner's sign-off" and changes nothing until an owner touches.
- **A role is not a signing right.** The member screen shows both. When an owner invites or changes someone, one touch signs the rights that fit the role. When an admin invites an editor, that editor can write and ask for approval, but sign off nothing until an owner signed.
- **Taking a right away in the app** also calls `signing.withdraw`, by whoever may do it today. For an owner it asks for another owner's touch.
- **The shortener:** while a new or changed one waits, links go out as written, as when the shortener is down (ADR-0058). The fingerprint is the first 16 bytes of the SHA-256 of its API key.

### Connecting a channel

PRD-010 left open whether a connect gets bound to a signed statement. It doesn't:

- A signed start proves who began a connect, not who finished it at the network. Only a callback on the broker's own host could show that, and it would make every operator change the redirect address in every network app.
- A send still needs a sign-off by a member who holds a right on exactly that channel, and an owner signs that right. PRD-010 already keeps a channel's id tied to one account at the network.
- The limit PRD-010 names stays, and so does its advice in the guide.

After a connect, a new channel has no signing rights and falls under the workspace policy. The app asks an owner for one touch that adds the channel for each member who reaches the whole workspace, and one for its brand if it has one. Until then nobody can sign for it, and the channel says so.

## Data

All tables are tenant tables under `tenant_isolation`, so [ADR-0109](../adr/0109-the-brokers-global-tables.md)'s list of global tables stays as it is. Only the broker writes them, except the last. The app reads them, except the columns named.

| Table | Holds | The app can't read |
| --- | --- | --- |
| `signing_statements` | nonce, expiry, exact bytes, assertion, key, when accepted | – |
| `signing_signoffs` | one row per publish entry, with the policy at that time, and when and why it ended | – |
| `signing_standing` | one row per standing entry | – |
| `signing_signers` | each member's rights and address | – |
| `signing_keys` | public key, credential id, RP ID, backup flags, state. A withdrawn or retired one is kept, so it is never accepted again | – |
| `signing_policies` | the workspace's and the brands' signed policies, each channel's brand and shortener | – |
| `signing_changes` | what waits, when it was announced, when it takes effect, how it ended | – |
| `signing_notices` | recipient, tries, state | the token hash |
| `signing_links` | enrolment links | everything |
| `break_glass_requests` | requests of the owner login, which alone writes them | everything |

- **State isn't stored twice.** Whether something is in effect follows from `signing_changes` and the clock, so a missed job never leaves a right open or closed.
- **`destination_sends`** gains the ids that covered each send, the planned day it counts for, the broker's last refusal, and in release 1 the verdict of `judgeCover`.
- **Three new reasons** in `destination_state_reasons`: `('draft','signoff_required')`, `('blocked','signoff_required')` and `('retry_wait','signoff_recheck')`. `destination_transitions` stays as it is.
- **The standing approval's unique index** changes so that one renewal fits beside the current one, and a constraint keeps their windows apart.
- **`signoff_requests`** is the app's own table. The guard on `post_destinations` accepts a finished one where it accepts an approval today, and `ck_dest_schedule_binding` compares instants (see [Time](#time)). The migration fills the approved instant and offset of approvals that are already bound, in batches, before the new constraint is added `NOT VALID` and validated.
- **A link names its workspace** (`/enrol#<workspace>.<token>`), so the broker finds it without a look across workspaces. Tokens are 32 random bytes, stored as SHA-256. They are in the fragment, so no server or proxy logs them.
- **Deleting:** statements, sign-offs and standing sign-offs go 180 days after they can no longer cover anything. Notice addresses go 30 days after the notice is settled. Rights, keys and policies stay as long as the workspace.
- **Export and erasure (PRD-012):** an export holds sign-offs, rights, public keys and policies, never a token or nonce. Erasing a person deletes their address and salt in the chain, in open notices and in open links; their id stays, as in the audit log ([Every change to the chain](#every-change-to-the-chain)).
- **Audit:** the broker writes the entry in the transaction of the change: a key enrolled, signed, revoked or retired; a right, policy or root changed; a change announced, stopped or in effect; a standing sign-off given or ended; a send refused. Routine upkeep writes none.

## Running it

- **The signing host** is a first-level host under the RP ID, for example `sign.example.com` beside `kronaut.example.com`. New settings: `KRONAUT_SIGNING_URL`, `KRONAUT_BROKER_SMTP_*` with the secret `broker_smtp_password`, and `KRONAUT_RELATED_ORIGINS` for a move.
- **Network:** a second listener in the broker's container, on a new network that only `broker` and `cloudflared` join. No published port. The listener binds only to the broker's address on that network, because `app` shares the network `db` with the broker. The compose check holds that `app` isn't on the new one, and a test that `app` can't connect.
- **The pages** are two small documents served by the broker, in English, Slovak and Czech, with a strict CSP, `no-referrer`, `noindex`, no cookie and no third-party file. Their routes go through `defineRoute` and have a committed snapshot of their own. Opening a page changes nothing; only its button does.
- **Rate limit:** every request has a limit, in one of three groups, so that a flood in one can't use up another:

  | Request | Limit |
  | --- | --- |
  | The two pages and their files | 60 a minute for an address, no limit over all. They are the same for everyone and served from memory without the database |
  | A call with a token that is open | 20 a minute for that token, whatever the others do |
  | A call with any other token | 30 a minute for an address and 300 a minute in all |

  The page itself can't be tied to a token, because that is in the fragment, which a browser doesn't send. So the page has no shared limit that strangers could fill; a flood large enough to choke the line is Cloudflare's to stop. A token is looked up by its hash with one indexed read before it is counted. These reads have one database connection of their own and a short queue, so a flood of wrong tokens never slows publishing. The address is the one `cloudflared` reports, which can be trusted because nothing else reaches this listener. The counters are in the broker's memory: a restart forgets them, and the tokens are too long to guess either way.
- **Cloudflare Access** must let the signing host through without a login. The guide says why.
- **`kronaut doctor`** is a new command, run with `docker compose exec app kronaut doctor`. It runs in the `app` container, because only that one has the socket, a way out to the internet and the database. `cli` and `migrate` reach nothing but the database.

  | It checks | How |
  | --- | --- |
  | HTTPS, the two hosts, the RP ID | from the settings |
  | The signing host reaches the broker, without a login, and not the app | the broker's `signing.check` returns a one-time value and shows it on its own host for a minute; `doctor` fetches it there through `packages/egress` |
  | The app's host doesn't serve it | the same fetch at the app's host finds nothing |
  | The broker's mail login | `signing.check` sends a test mail to an address that whoever runs `doctor` gives, and returns what the mail server said |
  | It isn't the app's mail login | `signing.check` returns host and user name, never the password; `doctor` compares them with the app's |
  | Members without a right or key, uncovered posts and automations, owners who can't be reached | from the tables |

  It ends with an error when one of these fails, and says which of them would stop the upgrade.
- **What stops the upgrade to release 1** is what `migrate` can see before it changes anything: slice 5 gives it the public URL, the signing URL and the broker's mail host, user and sender as settings, without the password and without a new network. It stops when one is missing, isn't HTTPS, names an IP address or isn't a first-level host under the same domain. Compose itself refuses to start without the password file.
- **What only a running broker can show** can't be known before the upgrade that brings it. So the app runs `signing.check` after each start, without a mail, and Settings → Signing says what is wrong. Nothing is lost by it, since release 1 refuses no publish. An owner can't set up the main key without a link that arrived by the broker's mail and opened on its host. **The upgrade to release 2** therefore reads the proof from the database: a workspace with a main key has both.
- **Development** uses `localhost` as RP ID, with the app and the signing host on `app.localhost` and `sign.localhost`. Slice 1 proves that with Chromium's virtual authenticator. If a browser refuses it, the guide for contributors names a local domain with a certificate instead.

**Limits** (tuning values, in one file):

| Value | Setting |
| --- | --- |
| Entries in one statement | 100 |
| Time to touch | 5 minutes |
| Open statements for one person | 20 |
| Enrolment link and received key | 24 hours |
| Clock allowance | 60 seconds |
| Time to announce a change | 7 days |
| Test mails | 5 a day for the instance, with a fixed text; they never take the place of a notice |

## Every attack ADR-0096 names

Slice 6 has one test for each, through the broker's client as a broken-into app would call it, and with the app role's own database login. "Refused" means that nothing reaches the fake network.

| The attacker | What stops it |
| --- | --- |
| schedules a post nobody signed, or changes the text after the touch | no matching sign-off |
| replays an old assertion, or one from another workspace | the nonce and the workspace in the statement |
| copies a destination, or makes one again under the same id | the destination's id in the entry; the send record |
| sends early, late, or reports another time | the broker's clock |
| reverts a post to a version signed earlier | that version ended |
| brings back a post that a person canceled, or a key that was revoked | the withdrawal in the broker |
| adds a channel with a looser policy | the signed channels and policy |
| lowers the approval count, or turns self-approval on, in the app's tables | only the signed policy counts |
| makes themselves an owner, or gives themselves a right, in the app's tables | only signed entries count |
| names another requester, or hides that an agent wrote the text | both are in the entry the person signed |
| enrols a key of their own | the link goes only to the member's address; the key needs a touch and waits 24 hours |
| changes the address the warnings go to | signed by an owner, waits, and the old address is warned |
| swaps one owner touch for a change of power | the notice, the 24 hours and the link that stops it |
| adds the removed holder of the main key again, to use that key | the key is suspended in the broker, not only in the app |
| reports that an owner left or was erased, so nobody is warned | the owner stays listed until another owner's touch; a change still needs an owner who was reached |
| holds back the notices | they are the broker's, with its own login; without one, nothing starts |
| changes the shortener or its account | signed, with the key's fingerprint |
| sends more than a cap | the broker's own count |
| sends an unclear post again | `from` with the `send_id` |
| makes a passkey prompt on another site under the same domain | the exact list of origins |
| uses a sign-in passkey, a waiting key or a revoked key | the key list and its state |
| confirms as an API key, agent, MCP tool or reviewer | they have no key, and the routes refuse them |
| writes or reads the broker's tables or the break-glass requests | database rights (`TEN-04`) |

## Slices

An interactive session builds each slice as its own PR into `main`, in this order. There are no TASK files, as in PRD-010: the work touches keys, database rights, `docs/**` and `infra/**`. After every slice `main` can be released. Until slice 5, everything here stays off unless `KRONAUT_SIGNING_URL` is set, and the guide doesn't mention it.

**Slice 1: the broker's own way out.** Signing host, mail login, `doctor`, compose rules. Done when:

1. The signing host answers from the broker; the app answers nothing there, and the broker nothing on the app's host.
2. The compose check fails when anything but `broker` mounts the mail secret, or when `app` joins the new network. From `app`, a connection to the signing listener fails.
3. `doctor`, run in the `app` container of the real Compose stack, passes on a correct setup. It names each missing setting, a signing host that reaches the app, and a mail login that is refused or is the app's.
4. A page can't be framed, sets no cookie and is refused above its limit. While strangers use up the limit for wrong tokens, a person with an open one still loads the page and confirms.

**Slice 2: the chain.** `packages/signing`, the tables, root, rights, keys, policy, notices, links, the break-glass commands, Settings → Signing. Done when:

1. Every row of the tables under [Enrolling a key](#enrolling-a-key), [Every change to the chain](#every-change-to-the-chain), [Notices](#notices-and-the-24-hours) and [The break-glass commands](#the-break-glass-commands) behaves as written.
2. Nothing that gives power is in effect without a notice that arrived, tested with a clock and a mail server that fails, refuses and recovers.
3. A break-glass withdrawal holds at the next decision while the app calls nothing.
4. As `kronaut_app`, writing any of the tables and reading a token fails.

**Slice 3: sign-offs in a person's flows.** Prepare, touch, do, for each row of [Who touches, and when](#who-touches-and-when), with `judgeCover` for sign-offs. Done when:

1. Every row of the tables for [withdrawals](#every-act-that-withdraws), [sign-offs](#every-outcome-of-a-sign-off), [time](#time) and [sending again and the rest](#sending-again-and-sending-the-rest) behaves as written, with enforcement switched on in the test.
2. A property test over random edits, moves, sibling changes and sign-offs never finds a covered send whose content, channel or time nobody signed.
3. The times agree between app and broker on both sides of a clock change, in a gap, and after a changed tzdata.
4. 250 imported posts on one channel take three touches, and on three channels eight, because 33 whole posts fit in a statement. A changed one in between refuses only its batch.
5. A key, a connected agent and each MCP tool get 403 or have no field for a sign-off.

**Slice 4: standing sign-offs.** Agents, feeds, series, evergreen, renewal, the cap. Done when:

1. Every row of [How ADR-0084's conditions are checked](#how-adr-0084s-conditions-are-checked) and of the renewal table behaves as written.
2. Two sends at once at the edge of the cap: one goes out.
3. A renewal leaves no gap and gives no second cap on the day of the change.
4. A loss of the signer's right stops the next send; giving it back lets later ones go; a removal ends it for good.

**Slice 5: release 1.** Report mode, the setup guide in the app, the upgrade check. Done when:

1. Every publish records what `judgeCover` says, and none is refused for it. No schedule is either: an agent with a standing approval, a feed, a series, an evergreen post and a person without a key all publish as before the upgrade, with nothing signed.
2. The app shows an owner what is left to do: rights, keys, standing sign-offs, uncovered posts, each with its touch.
3. `migrate` stops, with the reason, on an instance whose settings lack HTTPS, a domain name, the signing host or the broker's mail login, before it changes anything. A setting that is there but doesn't work shows in Settings → Signing after the start.
4. A workspace with two owners, five members, a feed, a series, an evergreen post, an agent and 150 scheduled posts gets to "nothing left" by following the guide.

**Slice 6: release 2.** Enforcement. Done when:

1. Every row of [Every outcome at publishing](#every-outcome-at-publishing) and [A queued post](#a-queued-post) and of [the attacks](#every-attack-adr-0096-names) has its test.
2. An uncovered post is held, and one touch per member releases 100 destinations.
3. An instance that never ran release 1 can't reach release 2.
4. Nothing uses `resend_send_id` or ADR-0108's confirmation any more; `acknowledgeDuplicate` stays as the question the page asks before the touch.
5. The agent run of [Goal](../GOAL.md) passes again, with its standing approvals granted a day before.

## Rollout

**Release 1** is slices 1 to 5, **release 2** is slice 6. In report mode Settings → Signing lists each publish that release 2 would have refused, with its reason.

What an existing workspace goes through, in order:

1. **An owner sets up the main key.** Any owner can, and the first one finished holds it. The address is the one they type, with their account's address filled in. They get the link there, so a wrong one can't be used. The broker tells the other owners; for this one mail it takes their addresses from the app, since no signed ones exist, and a wrong one only loses a warning.
2. **They sign the policy as it is** in the same touch, then the rights of each member in one more. Rights work at once; other owners wait 24 hours.
3. **Each member enrols a key,** an owner signs them together, and they wait 24 hours.
4. **Each person signs what is theirs:** standing approvals, feeds, series, evergreen posts. These wait 24 hours too.
5. **Everyone signs the posts already scheduled,** up to 100 destinations per touch. Nothing waits here.

That takes at least two days, so the release notes ask for a week between the two releases.

- **Release 2 refuses to install** when release 1's migration isn't there, or came in the same run, unless the instance has no workspace. So a new server starts with release 2, and nobody skips release 1. It lists what isn't covered, workspaces without a main key included, and goes on only after `docker compose run --rm migrate migrate --accept-uncovered`.
- **A new workspace** sets up its main key during onboarding. The first posts a person schedules go out right away. An agent's standing approval waits its 24 hours (ADR-0096 accepts that).
- **Going back** from release 2 to release 1 is starting the older image, because slice 6's migration removes nothing. The guide says so.
- **Docs:** each slice updates the chapters it changes: [Security](../architecture/06-security.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md), [Data model](../architecture/04-data-model.md), [Scheduling flow](../architecture/14-scheduling-flow.md), [Operations](../architecture/11-operations.md), [Self-hosting](../guides/self-hosting.md) and [Connect an agent](../guides/connect-an-agent.md). Slice 5 sets out what people have to do, in all three languages.

## Testing

- **Database tests** for every row of every table, through the routes or the worker, with the real broker behind them and its clock set by the test.
- **`judgeCover` and `judgeChange`** are pure, so their full tables run as unit tests with fixed inputs. The database tests then only show that the right facts reach them.
- **Passkeys** in unit tests come from a small software authenticator in the test folder. Playwright uses Chromium's virtual authenticator.
- **New ids** in [Security tests](../reference/security-tests.md), each added with the slice that tests it: `SIG-01 no_send_without_signoff`, `SIG-02 signed_version`, `SIG-03 chain_only_signed`, `SIG-04 power_waits_announced`, `SIG-05 break_glass_bypasses_app`, `SIG-06 standing_cap_broker_count`, `SIG-07 assertion_checks`, `SIG-08 agents_never_sign`. `TEN-04` gets the new tables, and the secret canary covers link tokens and the mail login.
- **Real app:** `pnpm verify:drive` for setup, scheduling, approving, a held post and stopping a change from the mail, on a phone and a computer.

## Decisions

| Decision | Reason |
| --- | --- |
| The sign-off comes before the act | Scheduling first would leave posts that look scheduled but won't go out when someone closes the prompt |
| Uncovered posts are held at the claim, and a late refusal goes through `retry_wait` | ADR-0096 names the claim, and ADR-0007 fixes the transitions. The broker's answer is still the only one that lets a post out |
| An owner who left or was erased stays listed until another owner's touch, or the break-glass command | Otherwise a broken-into app could take away whoever would be warned |
| A withdrawal names the sign-offs it ends | It can be repeated at any time without reaching a newer one |
| No mark for a used sign-off | The send record already says what may go out. Two records of the same fact could disagree |
| `from` covers "send again", "send the rest" and releasing `blocked` | They ask the same: from which part on, and after which send |
| "Publish now" signs the broker's present time | Otherwise the statement would need a kind of time that never ends |
| The stricter of the policy then and now, for every field, until the main post is live | One rule answers tightening, loosening and the tolerance. After that ADR-0104 keeps an approval that a person gave |
| A right is judged when the sign-off is accepted, for a standing one at each send | A given approval stands (ADR-0104); a standing one is only as good as the person behind it (ADR-0084) |
| A revoked key's sign-offs end, a removed member's stand | A revoked key may have been in someone else's hands. A person who left still meant what they signed |
| Changes in effect survive the key that signed them | Otherwise one lost phone would take every right and policy with it |
| A notice counts on a confirmed address only | Accepted by a mail server alone would let a typing mistake start the clock |
| Seven days to announce, then the change ends | Nothing waits forever, and a forgotten change can't start months later |
| The cap is counted from the send records, by the planned day | By the day of sending, a post delayed past midnight would take the next day's place |
| A renewal starts where the current window ends | It closes the gap without breaking 90 days or "one at a time", and no post has to change its cover |
| The rest of a post under a standing sign-off alone stays with the key | ADR-0096 lets new sign-offs release a `blocked` post; ADR-0104 came later and names this case |
| Every cancel, edit and revoke is told to the broker | A "no" that only stands in the app's tables could be taken back there |
| The broker reads break-glass requests before each decision, and is woken by the database | A job in the app could be held back, and a look across workspaces would need a new ADR |
| An address is signed as a salted hash | A person can be erased without breaking a statement that names others |
| One key per workspace | Accepting a key known from another workspace would need a look across workspaces |

## Open questions

None that stop the build. Two costs to know before release 1:

- With the default tolerance of 0, each moved post asks for a touch, also under `none`. A workspace that finds this too much raises the tolerance, which an owner signs.
- Someone who signs in ten workspaces enrols ten keys. ADR-0096 ties the chain to a workspace; sharing a key would be a new decision.
