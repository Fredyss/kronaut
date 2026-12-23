# ADR-0100: A post an agent wrote in stays agent-written

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0012](0012-agent-authorship-derived-in-the-database.md): the mark sits on the post, not on each destination, and a person's edit no longer ends it. It also closes the first known limit of [ADR-0099](0099-built-in-assistant-drafts-only.md).
- **Enforced by:** `agent-mark.db.test.ts` and `agent-copies.db.test.ts` in `apps/server/src/flow/posts/schedule/`, `signature-safety.db.test.ts` there, `packages/db/src/migrate-agent-mark.db.test.ts` and `packages/db/test/agent-dirty-guard.sql`.

## Decision

Once an agent changes a post's content, the whole post is agent-written for good. Whatever a person changes afterwards, a full rewrite included, scheduling any of its channels needs a person's approval, or a standing approval where [ADR-0084](0084-standing-approval-for-an-api-key.md) lets the key schedule it.

- **Content means what gets published:** texts, media, alt text, settings, the publish type, the delivery mode (publish by itself or remind a person), the signature opt-out, and which channel gets which text. Removing a channel isn't writing, because nothing new goes out. Every change that marks a post today still does. Every kind of grant counts as an agent.
- **Asking for an approval or scheduling isn't writing.** A key that only does that with a person's post doesn't mark that post. A copy made in a key's name is marked, as today: a repeat of a series the key owns, or its evergreen copy. The database sees a key writing a new post.
- **The database sets the mark from the actor and never clears it,** like `other_key_edited` in migration 0047.
- **Copies inherit it:** a duplicate, a repeat of a series and an evergreen copy, also when the source was rejected and never scheduled. The database can't see that a post is a copy, so here the server passes the mark on, as it does today.
- **It starts with the migration.** A post is marked then when any mark of today still holds: `agent_dirty`, `agent_content` on a destination, or `agent_authored` in a destination's newest revision. The last one keeps a post rejected before the migration marked. It can also mark a person's post that a key only submitted before the migration. Telling those apart works only for posts written since migration 0047, and one approval too many is safer than one too few.
- **What already runs:** a mark lost before the migration isn't restored, so its series and evergreen posts go on without an approval. An evergreen post the migration marks is different: from then on each copy asks for an approval, even if copies go out without one today. A channel that had left draft at the migration, a `blocked` one or one being published included, keeps today's check until it goes back to draft or its content changes, so it can still go out or be sent again. Moving a scheduled one to another time takes it back to draft for a moment, so a moved one needs an approval.

A person who wants a post that counts as their own writes a new one.

## Why

Today a person's change after a recorded revision clears the mark (`trg_revision_dest_agent`, migration 0025). Swapping an image is enough, and so is replacing a channel or pointing it at another variant. A duplicate of a rejected post loses it as well, because the freeze has cleared `agent_dirty` and nothing was scheduled (`tainted` in `clone.ts`). Under policy `none` the agent's words then go out with nobody's approval, right after a person rejected them. The glossary already promises the opposite.

Whoever relies on this mark, a customer or ADR-0096's sign-offs, needs it to mean one thing. Loosening it later is easy; explaining a rejected text that went out is not.

## Rejected

- **A lasting mark per destination.** Texts live in variants that a person can point any channel at, so the agent's text could still move to an unmarked channel. It wouldn't free the person's own channels either: a draft's channels are scheduled together, and one marked channel already holds all of them.
- **Clear the mark when a person rewrites the text.** The database would have to judge how much of the agent's text is left. Any threshold lets a changed comma or most of a planted text through.
- **Compare only the text and ignore images and settings.** It closes the image swap but still clears the mark on a one-letter edit.
- **Restore marks lost before the migration.** A working series would stop and ask for an approval of every repeat. The price: a copy made from a rejected agent post before the migration stays unmarked and can still go out without an approval under policy `none`.
- **Leave it as a known limit.** The assistant of ADR-0099 makes this path common, because the person who edits is the one who asked for the text.

## Consequences

- Under policy `none`, a person who rewrites an agent's draft still asks for an approval. Someone alone in a workspace with self-approval on approves it themselves.
- A new series or evergreen post made from an agent's draft asks for an approval of every repeat, even after a person rewrote it. Today that ends with the rewrite.
- After the migration, every evergreen post it marks, and every series whose latest repeat it marks, asks for an approval of each copy, though some run without one today. Examples: an agent's post that was approved or rejected but never scheduled, the other channels of an evergreen post where the agent wrote only one, and a person's own post that a key only submitted. A copy nobody approves before its slot isn't published. The release notes say so.
- A channel of a marked post that was approved for a fixed time and then ends up failed, blocked or unconfirmed can't be sent again at another time: the approval covers its own slot only, and a new one can't be requested once a channel has left draft (only one that needs a person's consent, such as TikTok, can go back to draft). A person duplicates the post and gets the copy approved. Before, a rewrite by a person avoided this.
- Policy `required` doesn't change: everything there needs an approval already.

## Revisit when

People often rewrite agent drafts completely, or build series from them, and the extra approvals get in their way.
