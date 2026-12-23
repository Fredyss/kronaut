# ADR-0101: Standing approval for an agent that signs in

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (who can hold one, and granting for several channels at once), [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (an OAuth grant can't hold one)
- **Enforced by:** nothing yet. Planned: db tests that an OAuth grant with a standing approval schedules and publishes without an approval of each post; that every way a connection ends voids the posts scheduled under it; that a new connection of the same app starts with none; that an `internal_ai` grant can't hold one; and that a request for several channels grants all of them or none.

## Decision

A person can give a standing approval to a connected agent, one that signs in with OAuth such as a chat app, on the same terms as to an API key.

- **Everything in ADR-0084 and ADR-0085 applies unchanged:** one agent and one channel each, a window of at most 90 days, a daily cap, blind to the content, granted by a person with step-up, no route for any agent. Where they say "key", read "key or connected agent". Channels that need a person's consent on each post stay excluded (ADR-0087), and so does publishing at once.
- **It is never part of the sign-in.** The consent page doesn't offer it. A person grants it afterwards in Kronaut, to a connection that was allowed to schedule.
- **It belongs to one connection.** When the connection ends, its standing approvals end with it, and posts still scheduled under them lose their cover at once. That holds for every ending: a person disconnects it, the app gives up its token, a token is reused, the app signs in again, or the connection expires.
- **Signing in again starts without one.** A person grants it again. The new connection can't schedule the old one's posts under it, because it didn't write them.
- **Unverified apps may hold one.** The grant screen repeats what the consent page said about the app: its name, and its host or "not verified".
- **Several channels in one step.** A person can pick several channels with one window and one cap per channel. It creates a separate standing approval for each, so each counts and is revoked on its own. Every channel gets ADR-0084's checks, and if one fails, none is granted. This holds for API keys too.
- **The built-in assistant never holds one** ([ADR-0099](0099-built-in-assistant-drafts-only.md)).

## Why

The chat apps most people use connect only by sign-in. Without this, each of their posts waits for a person, and Goal outcome 3, that approval doesn't slow a trusted agent down, holds only for people who can set up an API key. ADR-0084 and ADR-0088 both left this step to its own ADR.

The risk is the one ADR-0084 accepted, with two differences:
- **Who can steer it:** anyone who can use the person's account in the chat app, and any web page or message the app reads. The cap, the window, the notice for each post and the revoke bound that, as for a key.
- **Who the app is:** an app that registers itself picks its own name. The person has already allowed that connection, and the screen shows again that the name isn't verified.

A connection's tokens are safer than a key: an access token lives an hour, works only on the workspace's MCP address, and a reused refresh token ends the connection.

## Rejected

- **Keep it for API keys only.** The people who most need it can't use a key in their chat app.
- **Offer it on the consent page.** Connecting an app would then hand it the right to publish in one click, before anyone has seen it write.
- **Carry it over when the app signs in again.** A new sign-in may come from someone else at the app or with other permissions, and nobody would have decided about it.
- **Only for apps whose host is verified.** Which way an app registers is its maker's choice, and people could not tell why one app may and another may not.
- **A lower cap or a shorter window than for a key.** The harm of a wrong post is the same, and two sets of limits are harder to explain.
- **One standing approval for all channels.** ADR-0084 rejected it, and picking several channels in one step gives the same comfort.

## Consequences

- A chat app nobody uses for 30 days loses its connection (ADR-0088), and with it the cover of posts scheduled further ahead. They go back to draft, or to blocked once part of one is live, and the granter and the sponsor are notified.
- A connection can also end without anyone deciding it, for example when an app refreshes twice in parallel. The person then connects and grants again, and approves or rewrites the posts that lost their cover.
- Under [ADR-0096](0096-signed-publishing.md), each one is a standing sign-off like any other, with its 24-hour wait.
- The build updates the glossary, the Security chapter, the data model, the agent guide and the in-app text that say "API key".

## Revisit when

A standing approval of a chat app is misused, or apps lose their connection so often that granting again gets in people's way.
