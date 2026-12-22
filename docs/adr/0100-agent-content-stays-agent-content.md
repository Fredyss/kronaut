# ADR-0100: A post an agent wrote in stays agent-written

- **Status:** Proposed
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0012](0012-agent-authorship-derived-in-the-database.md): the mark sits on the post, not on each destination, and a person's edit no longer ends it. It also closes the first known limit of [ADR-0099](0099-built-in-assistant-drafts-only.md).
- **Enforced by:** nothing yet. Planned: db tests that a rejected agent post still needs an approval after a person changes its text, an image, a setting or the publish type, adds or swaps a channel, points a channel at another variant, or duplicates it; that a series repeat and an evergreen copy of it do too; that a post rejected before the migration is still marked after it; and that a key's request or schedule leaves a person's post unmarked. The test "clears when the owner edits the text" turns around.

## Decision

Once an agent changes a post's content, the whole post is agent-written for good. Whatever a person changes afterwards, a full rewrite included, scheduling any of its channels needs a person's approval, or a standing approval where [ADR-0084](0084-standing-approval-for-an-api-key.md) lets the key schedule it.

- **Content means what gets published:** texts, media, alt text, settings, the publish type, the signature opt-out, and which channel gets which text. Every change that marks a post today still does. Every kind of grant counts as an agent.
- **Asking for an approval or scheduling isn't writing.** A key that only does that with a person's post doesn't mark it.
- **The database sets the mark from the actor and never clears it,** like `other_key_edited` in migration 0047.
- **Copies inherit it:** a duplicate, a repeat of a series and an evergreen copy, also when the source was rejected and never scheduled. The database can't see that a post is a copy, so here the server passes the mark on, as it does today.
- **It starts with the migration.** A post is marked then when any mark of today still holds: `agent_dirty`, `agent_content` on a destination, or `agent_authored` in a destination's newest revision. The last one keeps a post rejected before the migration marked. It also keeps a person's post marked that a key only submitted, because the two can't be told apart. A mark lost earlier isn't restored, so series, evergreen posts and failed posts that run without an approval today keep working.

A person who wants a post that counts as their own writes a new one.

## Why

Today a person's change after a recorded revision clears the mark (`trg_revision_dest_agent`, migration 0025). Swapping an image is enough, and so is replacing a channel or pointing it at another variant. A duplicate of a rejected post loses it as well, because the freeze has cleared `agent_dirty` and nothing was scheduled (`tainted` in `clone.ts`). Under policy `none` the agent's words then go out with nobody's approval, right after a person rejected them. The glossary already promises the opposite.

Whoever relies on this mark, a customer or ADR-0096's sign-offs, needs it to mean one thing. Loosening it later is easy; explaining a rejected text that went out is not.

## Rejected

- **A lasting mark per destination.** Texts live in variants that a person can point any channel at, so the agent's text could still move to an unmarked channel. It wouldn't free the person's own channels either: a draft's channels are scheduled together, and one marked channel already holds all of them.
- **Clear the mark when a person rewrites the text.** The database would have to judge how much of the agent's text is left. Any threshold lets a changed comma or most of a planted text through.
- **Compare only the text and ignore images and settings.** It closes the image swap but still clears the mark on a one-letter edit.
- **Restore marks lost before the migration.** A working series would stop and ask for an approval of every repeat, and copies can't be traced to their source anyway.
- **Leave it as a known limit.** The assistant of ADR-0099 makes this path common, because the person who edits is the one who asked for the text.

## Consequences

- Under policy `none`, a person who rewrites an agent's draft still asks for an approval. Someone alone in a workspace with self-approval on approves it themselves.
- A new series or evergreen post made from an agent's draft asks for an approval of every repeat, even after a person rewrote it. Today that ends with the rewrite.
- Policy `required` doesn't change: everything there needs an approval already.

## Revisit when

People often rewrite agent drafts completely, or build series from them, and the extra approvals get in their way.
