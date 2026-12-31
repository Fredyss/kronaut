# ADR-0130: People answer comments from the networks in Kronaut

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (answers wait after a restore), [ADR-0027](0027-frozen-scope-vocabulary.md) (one more action no key can hold, `answers:send`), [ADR-0096](0096-signed-publishing.md) (an answer needs a sign-off of its own), [ADR-0108](0108-send-again-until-signed-publishing.md) (a person may send an unclear answer again)
- **Enforced by:** for reading, `broker/audience/read.db.test.ts`, `records/audience/tasks.db.test.ts` and `actors/audience/audience.db.test.ts` (what a read stores and when a comment is emptied) and `packages/db/test/privileges.sql` (what the app can't read). Planned for answers ([PRD-021](../specs/PRD-021-answering-comments.md)): database tests for every row of the outcome table of a send, a database guard that refuses sending for any actor that isn't a person, and an agent's text for a person who may not approve.

## Decision

Kronaut reads the comments under posts it published, and a person answers them there. A comment that someone wrote on the network is an **audience comment**, and what the channel writes back is an **answer**. Neither is a post, a part of a post or a comment that members write to each other in Kronaut.

**Only a person sends an answer.**

- **One answer, one decision.** A signed-in person sends each answer after seeing the comment and the exact text. No API key, agent, job or rule sends one, a standing approval never covers one, and there is no way to send several at once.
- **The approval rules of the channel hold.** The sender always needs a role that may schedule posts there. Beyond that, every row that fits has to hold, not only one:

  | Who wrote or last changed the text | Policy `none` | Policy `required` |
  |---|---|---|
  | The person who sends it | nothing more | must be allowed to approve, if the policy allows approving one's own work |
  | Another person | nothing more | must be allowed to approve |
  | An agent, at any time | must be allowed to approve; the agent's sponsor only if the policy allows approving one's own work | the same |

  So whoever rewrites an agent's draft and sends it fits two rows: under `required` they also need a policy that allows approving one's own work.

  Sending counts as one approval and needs the same recent sign-in. Where the policy asks for more than one, answers can't be sent from Kronaut, and the page links to the network instead.
- **It is never sent twice by itself.** After an unclear reply from the network an answer is `unconfirmed`. A person looks at the network and decides. If they send it again, ADR-0108's terms hold: a person in a session who confirmed that it may appear twice, one more send, bound to the one send it follows, not after a restore, and only until signed publishing is enforced. Kronaut may find out by itself that it is live, never that it isn't.
- **After a restore,** an answer that was a draft in the backup may have gone out since. It can be sent only once its comment has been read again and the person saw the answers already there.
- **With signed publishing,** an answer needs a sign-off that names the channel, the comment and the text. Until the broker can check that, enforcing signed publishing switches answering off.

**Comments are borrowed, not kept.**

- **Only while the network shows them.** Kronaut empties a comment as soon as a read that covers its place no longer shows it, and in any case 48 hours after it was last seen, or sooner where the network's rules say so. Emptying removes the text, the name and the network id of its author, and the network's id of the comment, which on some networks names the author. What remains is a keyed hash of that id, so that Kronaut knows the comment if it comes back.
- **Only for recent posts.** Comments are read for 30 days after a post went live. So the last ones are gone about 32 days after it.
- **At once** when the channel is disconnected or its data has to go, when a member deletes the post in Kronaut, and when a member removes a comment. A removed one doesn't come back with the next read.
- **Only what the page needs:** text, the author's public name and network id, the time, and which comment it answers. No picture, no profile, nothing that joins one person's comments across channels, and no search by person.
- **They don't travel.** Comment text isn't in emails, webhooks, the audit log, logs or a workspace export. A backup holds what was there that night, for as long as backups are kept.
- **An answer stays with its post,** because it is what the workspace published. It holds no copy of the comment.

**Only comments under the workspace's own published posts.** No private messages, no mentions, no comments under posts made elsewhere, no hiding or deleting on the network, and nothing automatic.

## Why

Until now every text that left Kronaut was a post that went through a schedule and an approval, and it held no data of people outside the workspace apart from invited reviewers. This opens both, so both need a fixed limit. An answer is public under the customer's name, and it reaches a stranger directly.

Several networks limit how long such data may be kept, and they differ. One rule that follows what the network still shows meets them, and it also carries out a commenter's own deletion without anyone asking.

## Rejected

- **Answers as posts with one part.** The calendar, the approval requests and eleven destination states would carry something without a schedule. A stranger's text would become a part of a post's data.
- **Any editor may send, whatever the policy says.** Whoever isn't trusted to publish a post could publish an answer.
- **A standing approval for answers.** It looks at no text, and here strangers choose what the agent reads just before it writes.
- **Keep nothing and ask the network each time the page opens.** Then nobody can see what is new or mark a comment as done, and each view costs calls.
- **Keep comments for good, as a history with each customer.** It is a customer database, which nobody asked for, and several networks limit how long the data may be kept.
- **Read comments under every post of the channel.** It needs a second list of posts that Kronaut knows nothing about.

## Known limits

- A comment on a post older than 30 days isn't seen in Kronaut.
- A network that can't be read for 48 hours empties the list. It fills again with the next read.
- What an author changes or deletes on the network reaches Kronaut with the next read, which can be 12 hours later, or 48 when reads fail.
- On a post with more comments than Kronaut reads, a deleted older comment is gone after 48 hours, not with the next read.
- An answer may name the person it answers. It stays until its post is deleted.

## Revisit when

- customers ask to answer comments under posts they made elsewhere, or private messages;
- a network's rules allow less than 48 hours for text;
- answering one at a time is too slow for real use.
