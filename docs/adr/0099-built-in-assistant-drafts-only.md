# ADR-0099: The built-in assistant only proposes drafts

- **Status:** Proposed
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0039](0039-server-side-ai-has-zero-tools.md): a built-in assistant may propose a series of posts, which that ADR ruled out for v1. Its zero-tools rule stays.
- **Enforced by:** nothing yet. Planned: `INJ-01`, `SEC-01` over the prompts, and a db test that a post saved from a proposal can't be scheduled without a person's approval.

## Decision

Kronaut gets an assistant of its own for people who bring no agent. From a short brief it proposes texts, alt text, hashtags and times for one post or a series, and rewrites a text for another network. It decides nothing.

- **Zero tools.** The server picks the context before it calls the model, and the model returns a structured proposal. Nothing in the answer makes the server fetch, call or change anything.
- **A person saves.** A proposal isn't a post until a member saves it in a session. A proposed time schedules nothing.
- **Saved content is agent content.** It is written as an `internal_ai` grant ([ADR-0013](0013-access-grants-and-grant-tokens.md)) sponsored by the member who saves, also when they edited the proposal first. So it always needs a person's approval ([ADR-0012](0012-agent-authorship-derived-in-the-database.md)).
- **That grant can only draft.** It has no token, so nothing outside the server can use it. It never gets `posts:submit`, `posts:schedule` or `posts:cancel`, and never a standing approval ([ADR-0084](0084-standing-approval-for-an-api-key.md)).
- **The output is untrusted.** It is shown as plain text and passes the same checks as text from any agent. No link or image in it is loaded.
- **Off by default.** It runs only after the operator sets a model key and an owner or admin turns it on for the workspace, on a screen that says what is sent and to whom.
- **What the model gets:** the brief, the brand's stored data, the chosen channels' names and limits, free queue times, recent post texts and the images the person picked. Never credentials, members' personal data or another workspace's data. Prompts and answers are not logged.
- **One model key per instance.** It is the operator's secret, held by the app like the SMTP password, not a workspace secret under [ADR-0095](0095-credential-broker.md). The operator pays and can set a monthly cap, checked before each call at the AI point of [ADR-0019](0019-entitlements-boundary.md).

The vendor, the model and the size of the cap stay two-way doors.

**Known limit:** a person can copy a proposal into a post by hand, and Kronaut then sees their own text. The same holds for text copied from any other AI.

## Why

Posts hold imported and pasted text, so what the model reads can carry instructions. With no tools and no way to save, the worst a planted instruction can do is put bad text in front of a person. Giving the assistant tools later is easy; taking away what customers rely on, or explaining a post nobody approved, is not.

## Rejected

- **Read tools the model calls itself.** Better answers on a large library, but more untrusted text and more calls per brief, for a need nobody has shown yet.
- **Tools that save or schedule.** A misled model could change the calendar.
- **Saving as the member.** The post would count as a person's own and could skip approval.
- **A model key per workspace.** It needs the broker of ADR-0095 first, and no customer has asked.

## Revisit when

- users often ask for something the server didn't put in the context;
- a customer needs their own model key or their own bill;
- the assistant should run without a person asking, for example weekly.
