# ADR-0099: The built-in assistant only proposes drafts

- **Status:** Superseded by [ADR-0118](0118-people-bring-their-own-agent.md)
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0039](0039-server-side-ai-has-zero-tools.md): a built-in assistant may propose several posts at once, which that ADR ruled out for v1. Its zero-tools rule stays.
- **Enforced by:** nothing yet. Planned: `INJ-01`, `SEC-01` over the prompts, a db test that a saved proposal can't be scheduled unapproved, one that a restricted member's proposal holds nothing they can't read, one that no model call holds data of two brands, one that a changed company or data list turns the assistant off until someone confirms again, and one that a grant with `ai:generate` is refused.

## Decision

Kronaut gets an assistant of its own for people who bring no agent. From a short brief it proposes texts, alt text, hashtags and times for one post or several, and rewrites a text for another network. It decides nothing.

- **Zero tools.** The server picks the context before it calls the model, and the model returns a structured proposal. Nothing in the answer makes the server fetch, call or change anything.
- **Only a member in a session asks and saves.** `ai:generate` on an API key or OAuth grant gives no access to the assistant. A proposal isn't a post until the member saves it. A proposed time schedules nothing.
- **Saved content is agent content.** It is written as an `internal_ai` grant ([ADR-0013](0013-access-grants-and-grant-tokens.md)) sponsored by the member who saves, also when they edited the proposal first. So it needs a person's approval even under policy `none`, by the same rule and with the same gap as text from any other agent ([ADR-0012](0012-agent-authorship-derived-in-the-database.md), known limits below).
- **The member's own limits hold.** The context holds only what the asking member may read, and a save is authorized as that member, with their current role and resource scope, before it is written as the grant.
- **That grant can only draft.** It has no token, so nothing outside the server can use it. It never gets `posts:submit`, `posts:schedule` or `posts:cancel`, and never a standing approval ([ADR-0084](0084-standing-approval-for-an-api-key.md)).
- **The output is untrusted.** It is shown as plain text and passes the same checks as text from any agent. No link or image in it is loaded.
- **Off by default.** It runs only after the operator sets a model key and an owner or admin turns it on for the workspace, on a screen that says what is sent and to whom. That yes covers the named company and the listed kinds of data. When either changes, the assistant is off for the workspace until an owner or admin confirms again; another model from the same company needs no new yes.
- **What the model gets:** the brief, the text the member asks to rewrite, unpublished drafts included, the brand's stored data, the chosen channels' names and limits, free queue times, texts of recently published posts and the images the person picked. Post texts and brand data come only from the brand being written for, or from the chosen channels when they have no brand. When the chosen channels span brands, each brand gets its own model call, and so do the channels without one. Never credentials, members' personal data or another workspace's data. Prompts and answers are not logged, and an unsaved proposal is kept only as long as a safe resend needs it.
- **One model key per instance.** It is the operator's secret, held by the app like the SMTP password, not a workspace secret under [ADR-0095](0095-credential-broker.md). The operator pays and can set a monthly cap for the whole instance, checked before each call. It protects their bill and is not an entitlement: the AI check of [ADR-0019](0019-entitlements-boundary.md) stays per organization and unlimited when self-hosted.

The vendor, the model and the size of the cap stay two-way doors for the operator; a new vendor still needs each workspace's yes.

**Known limits.** The first two are the same for any agent's text today:
- Once a revision is recorded, for example by a request that is then rejected, any change a person makes to a destination's content makes all of it count as theirs, and so does replacing or adding a channel. Swapping an image is enough, with the agent's words unchanged. Under policy `none` that destination then needs no approval. Closing this gap changes the database rule for every agent, so it gets its own decision.
- A person can copy a proposal into a post by hand, and Kronaut sees their own text.
- Saving a rewrite into a post an API key made counts as another agent's edit, so that key can no longer schedule the post under its standing approval. The post then needs a normal approval.

## Why

Posts hold imported and pasted text, so what the model reads can carry instructions. With no tools and no way to save, the worst a planted instruction can do is put bad text in front of a person. Giving the assistant tools later is easy; taking away what customers rely on, or explaining a post nobody approved, is not.

## Rejected

- **Read tools the model calls itself.** Better answers on a large library, but more untrusted text and more calls per brief, for a need nobody has shown yet.
- **Tools that save or schedule.** A misled model could change the calendar.
- **Saving as the member.** The post would count as a person's own and could skip approval from the start.
- **A model key per workspace.** It needs the broker of ADR-0095 first, and no customer has asked.

## Revisit when

- users often ask for something the server didn't put in the context;
- a customer needs their own model key or their own bill;
- the assistant should run without a person asking, for example weekly.
