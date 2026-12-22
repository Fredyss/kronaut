# ADR-0100: Agent-written content stays agent-written

- **Status:** Proposed
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0012](0012-agent-authorship-derived-in-the-database.md): a person's edit no longer ends agent authorship. It also closes the first known limit of [ADR-0099](0099-built-in-assistant-drafts-only.md).
- **Enforced by:** nothing yet. Planned: db tests that a rejected agent post still needs an approval after a person changes its text, an image, a setting or a channel, or duplicates it.

## Decision

Once a recorded revision marks a destination as agent-written, it stays agent-written for the life of the post. Whatever a person changes in it afterwards, a full rewrite included, scheduling it needs a person's approval, or the standing approval its key already has ([ADR-0084](0084-standing-approval-for-an-api-key.md)).

- **A channel added or swapped in later inherits the mark** when any destination of an earlier revision had it.
- **A copy inherits it too:** a duplicate, a repeat of a series and an evergreen copy, also when the source was rejected and never scheduled.
- **The mark stays per destination.** A channel whose own revisions no agent changed isn't marked because an agent changed another one.
- **The database decides,** from the actor and the recorded revisions, as in ADR-0012. The app can't clear the mark.
- **Older posts follow the new rule** at their next freeze. What is already scheduled stays scheduled.

A person who wants a post that counts as their own writes a new one.

## Why

Today any change a person makes after a recorded revision clears the mark (`trg_revision_dest_agent`, migration 0025). Swapping an image is enough, and so is replacing the channel. A duplicate of a rejected post loses it as well, because the copy looks only at marks that scheduling sets (`tainted` in `clone.ts`). Under policy `none` the agent's words then go out with nobody's approval, right after a person rejected them. The glossary already promises the opposite.

Whoever relies on this mark, a customer or ADR-0096's sign-offs, needs it to mean one thing. Loosening it later is easy; explaining a rejected text that went out is not.

## Rejected

- **Clear the mark when a person rewrites the text.** The database would have to judge how much of the agent's text is left. Any threshold lets a changed comma or most of a planted text through.
- **Compare only the text and ignore images and settings.** It closes the image swap but still clears the mark on a one-letter edit.
- **Mark the whole post.** Simpler, but one agent edit for one channel would hold back the person's own text on the others.
- **Leave it as a known limit.** The assistant of ADR-0099 makes this path common, because the person who edits is the one who asked for the text.

## Consequences

- Under policy `none`, a person who rewrites an agent's draft still asks for an approval. Someone alone in a workspace with self-approval on approves it themselves.
- Policy `required` doesn't change: everything there needs an approval already.

## Revisit when

People often rewrite agent drafts completely and the extra approval gets in their way.
