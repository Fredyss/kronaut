# ADR-0131: An agent that reads audience comments only drafts

- **Status:** Proposed
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0027](0027-frozen-scope-vocabulary.md) (two more grantable scopes and a second rule on which scopes go together, after `media:copy` in [ADR-0125](0125-a-program-copies-published-posts-to-the-customers-disk.md)), [ADR-0030](0030-frozen-mcp-tool-set.md) and [ADR-0086](0086-mcp-planning-tools.md) (two more MCP tools), [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md) (when the short links of an agent's post are created), [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (what the consent page offers together)
- **Enforced by:** nothing yet. Planned with the build ([PRD-021](../specs/PRD-021-answering-comments.md)): a database CHECK on the scopes of a grant, triggers that refuse such a grant deleting a post or touching one in a live review link, and a security test in which planted comments try each forbidden step.

## Decision

A person's own agent may read audience comments ([ADR-0130](0130-people-answer-comments-from-the-networks.md)) and draft answers. Before a person has looked, nothing such an agent does is published, changes a schedule, deletes a post or reaches anyone outside the workspace. Inside Kronaut it can change drafts, with the effects named under [Known limits](#known-limits). The maintainer chose this rule on 2026-12-30 from the three options compared here (see [Rejected](#rejected)). An agent that schedules or posts without a person needs its own key, without comments.

- **Two new scopes:** `audience:read` and `answers:draft`. Both are off until a person ticks them. No existing key or connection gets them, and `comments:read` and `comments:write` still mean the comments members write to each other.
- **A grant with `audience:read` may also hold only** `answers:draft`, `posts:draft`, `posts:submit` and the reads of brands, channels, groups, posts, media and analytics. The database refuses any other scope beside it. So it can't:
  - schedule, move, unschedule or cancel a post, or hold a standing approval;
  - fetch a file from a link, which could carry the workspace's data to a stranger's server;
  - add or delete media;
  - read or write members' comments, or read the audit log.
- **Short links wait.** Today asking for approval already creates a post's short links. For a post an agent wrote in, they are created with the approval, so a rejected draft leaves none.
- **It can't delete a post either,** although `posts:draft` allows that to other agents, because a deleted post can't be brought back.
- **It can't touch a post a client can see.** A review link shows a client each post as it stands now ([ADR-0090](0090-what-a-reviewer-sees-and-decides.md)). While a post is in a link that is neither revoked nor expired, such an agent can't change it, ask for its approval or withdraw a request.
- **A grant never gains the scope later.** As for every scope, a person makes a new key or connects the agent again. The key form and the consent page say what goes away when reading comments is ticked.
- **Two MCP tools:** `list_audience_comments` and `draft_answer`. There is no tool that sends.
- **Comment text is data.** It comes in the envelope for untrusted text with the source `audience`, without hidden characters and with a fixed length limit. The agent doesn't get the author's name or network id as such; within one answer of the tool, authors are "commenter 1", "commenter 2". A name someone wrote inside a comment stays, because it is part of the text.
- **An answer an agent touched stays agent-written for good,** as a post does ([ADR-0100](0100-agent-content-stays-agent-content.md)).

## Why

Anyone on the internet can write a comment, and an agent can't reliably tell a comment from an instruction. The harm comes from what else the agent may do. With a standing approval, one comment could make it publish on the customer's channel with nobody looking. So the limit sits on the rights, where the database can hold it, and not on recognising bad text.

It is a one-way door because keys and connections will be made under this rule. Giving more later is easy. Taking a right away breaks agents that work.

## Rejected

- **Warn, and let the person choose any mix.** The person who ticks the boxes can't judge this risk, and one bad comment is enough.
- **An agent for comments only, with no right to draft posts.** Safest, but most chat apps can hold one connection per workspace. Such a customer would have to choose between planning posts and answering comments. A draft is seen by a person before anything happens.
- **Filter comments that look like instructions.** It misses some and hides real ones.
- **Reuse `comments:read` and `comments:write`.** Agents that hold them today would start to read strangers' text without anyone deciding it.

## Known limits

- Kronaut can't see what else the agent is connected to. An agent that can also send mail or open web pages can be misled there. A person who gives the same app a second key that may schedule joins what this rule keeps apart. The consent page and the guide say so.
- A misled agent can fill drafts with nonsense, ask for approvals, and change drafts of posts, a person's too. A changed draft loses its open approval request at once and counts as agent-written for good, so it may miss its time. Apart from posts in a live review link, the agent can also change the labels of any post, a published one included. All of it stays inside Kronaut and is in the audit log. Asking tells the approvers and the workspace's own webhooks that something waits, with ids only in the webhook.
- A planted text can travel on: a misled agent writes it into a draft, and another agent, one that may schedule, reads that draft. A post another key wrote in never goes out under a standing approval (ADR-0084), but the second agent can be misled in what it writes itself. Drafts stay marked as untrusted text for that reason.
- A misled agent can put something it read in Kronaut into an answer. The person who sends it has to notice.
- The agent's maker receives the text of the comments. The customer decides that by ticking the scope.

## Revisit when

- people often need one connection for comments and scheduling, and a way exists to keep the two apart inside it;
- a network forbids passing comments to a customer's own agent.
