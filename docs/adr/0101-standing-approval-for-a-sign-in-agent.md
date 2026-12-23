# ADR-0101: Standing approval for an agent that signs in

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (who can hold one, and granting for several channels at once), [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (an OAuth grant can't hold one)
- **Enforced by:** nothing yet. Planned: db tests that an OAuth grant with a standing approval schedules and publishes without an approval of each post; that every way a connection ends takes the cover from posts scheduled under it, and that the connection ends even when that step fails; that an expired connection can't be granted one or publish under one; that a new connection of the same app starts with none; that an `internal_ai` grant can't hold one; that a request for several channels grants all of them or none; that a connection with no recorded redirect host can't be granted one; and that an ended one stays listed and can be revoked while a scheduled post uses it. Web tests that the screen names the number of scheduled posts that will stop before it asks to connect again, and that the grant screen shows who allowed the connection, the host or "not verified", and the redirect host with its loopback warning.

## Decision

A person can give a standing approval to a connected agent, one that signs in with OAuth such as a chat app, on the same terms as to an API key.

- **Everything in ADR-0084 and ADR-0085 applies unchanged:** one agent and one channel each, a window of at most 90 days, a daily cap, blind to the content, granted by a person with step-up, no route for any agent. Where they say "key", read "key or connected agent". Channels that need a person's consent on each post stay excluded (ADR-0087), and so does publishing at once.
- **It is never part of the sign-in.** The consent page doesn't offer it. A person grants it afterwards in Kronaut, to a connection that was allowed to schedule. Scheduling isn't ticked by default at the sign-in, so for a connection without it the screen says to connect again and allow it.
- **It belongs to one connection and is live only while that connection is.** A connection ends when a person disconnects it, the app gives up its refresh token, a refresh token or a sign-in code is used twice, the same person allows the same registered app again, or it expires.
  - **Ending comes first.** A connection ends even if taking the cover from its posts fails. That step follows right after and is retried, and until then the check at publishing refuses those posts.
  - **An expired connection counts as ended from that moment,** when one is granted and when a post is about to publish, not only after the daily clean-up.
  - **Lists name the agent on each and mark the ended ones,** for keys too. One whose agent or window has ended stays listed, with its revoke, until it is revoked or no scheduled post uses it and it no longer blocks a new grant. So nobody loses the way to stop an expired key's posts early.
- **A new connection starts without one.** A person grants it again. It can't schedule the old connection's posts under it, because it didn't write them.
- **A second connection of the same app can stay beside the first,** when another person allows it or the app registers itself anew. Each has its own standing approvals, and their caps add up. The grant screen shows other live connections with the same name, so a person can disconnect the old one. Kronaut never replaces one by its name, because an app picks that itself.
- **A sponsor who leaves or loses a right doesn't end the connection.** As in ADR-0084, that is caught at each post's claim.
- **Unverified apps may hold one.** The person who grants it often isn't the one who allowed the connection, so the grant screen shows what the consent page showed about the app, and who allowed it: its name, its host or "not verified", and the redirect host it signed in with, with the same warning for a loopback address.
  - The connection keeps that redirect host from its sign-in. One made before the build has none recorded, so it must connect again before it can be granted one.
  - Connecting again ends the old connection, and that stops the posts it scheduled, also those a person approved: each of these is blocked at its time, as today. So where a screen in Kronaut asks for it, it first says how many scheduled posts will stop, and links to them so a person can schedule them themselves first.
- **Several channels in one step.** A person can pick several channels with one window and one cap per channel. It creates a separate standing approval for each, so each counts and is revoked on its own. Every channel gets ADR-0084's checks, and if one fails, none is granted. This holds for API keys too.
- **The built-in assistant never holds one** ([ADR-0099](0099-built-in-assistant-drafts-only.md)).

## Why

The chat apps most people use connect only by sign-in. Without this, each of their posts waits for a person, and Goal outcome 3, that approval doesn't slow a trusted agent down, holds only for people who can set up an API key. ADR-0084 and ADR-0088 both left this step to its own ADR.

The risk is the one ADR-0084 accepted, with two differences:
- **Who can steer it:** anyone who can use the person's account in the chat app, and any web page or message the app reads. The cap, the window, the notice for each post and the revoke bound that, as for a key.
- **Who the app is:** an app that registers itself picks its own name. Whoever allowed the connection saw where it sends its sign-in, but the person who grants may be someone else: the sponsor may grant only where the policy allows self-approval (ADR-0084). So the grant screen shows them the same facts, and they judge the app themselves.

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
- A connection can also end without anyone deciding it, for example when an app refreshes twice in parallel. The person who allowed it then connects again, someone who may grants again, and a person approves or rewrites the posts that lost their cover.
- Under [ADR-0096](0096-signed-publishing.md), each one is a standing sign-off for one channel like any other. Every new connection waits 24 hours again before it publishes, also after an accidental end. Whether one touch may sign several channels is decided in ADR-0096's build.
- Connected agents are listed for owners and admins only, so another member who may approve can't grant one there. API keys have the same limit today.
- The build updates the glossary, the Security chapter, the data model, the agent guide and the in-app text that say "API key".

## Revisit when

A standing approval of a chat app is misused, or apps lose their connection so often that granting again gets in people's way.
