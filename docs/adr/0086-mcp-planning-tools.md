# ADR-0086: MCP planning tools

- **Status:** Accepted
- **Date:** 2026-12-03
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Spec:** [Security](../architecture/06-security.md), [Goal](../GOAL.md)
- **Amends:** [ADR-0030](0030-frozen-mcp-tool-set.md) (the tool set), [ADR-0072](0072-mcp-transport-and-auth.md) (query parameters, annotations)

## Context

The goal's first outcome is that an agent can do the whole job through the API or MCP. With the 13 tools of ADR-0030 an agent can draft, attach media from a link, ask for approval, schedule and read one post. It can't plan. It doesn't see what is already on the calendar or in a channel's queue. It can't move or pull back a post it scheduled, find media already in the library, or see how a channel grows. The REST routes for all of this exist and are open to API keys, so an agent on REST can do more than an agent on MCP. That breaks ADR-0072's rule that MCP is a thin adapter over REST.

Three of these routes take query parameters. ADR-0072 refused any tool route with a query schema until query passthrough was designed.

Since ADR-0084, a key with a standing approval schedules without a person's approval of each post. The `schedule_approved_post` description still says a post without an approval is refused.

## Decision

**Six tools are added** to the 13 of ADR-0030. The names stay frozen as before; this list extends them:

| Tool | Route | Action = scope | Idempotency key |
|---|---|---|---|
| `list_posts` | `posts.list` | `posts:read` | none |
| `get_channel_queue` | `channels.queue` | `channels:read` | none |
| `reschedule_post` ★ | `posts.reschedule` | `posts:schedule` | required |
| `unschedule_post` ★ | `posts.unschedule` | `posts:schedule` | required |
| `list_media` | `media.list` | `media:read` | none |
| `get_channel_metrics` | `analytics.channel_metrics` | `analytics:read` | none |

- Each one runs exactly one route, through `ctx.dispatch`, like the others (ADR-0072). Nothing a tool does is out of reach of the same key on REST.
- **Still never exposed:** approve, publish now, unpublish, delete, connect, settings, grants and standing approvals (ADR-0030, ADR-0084).
- "Add to queue" needs no new tool: it is `schedule_approved_post` with `mode: "queue"`, and `get_channel_queue` shows the slots it would take.

**Query parameters pass through.** This replaces ADR-0072's startup refusal of routes with a query schema.

- A tool whose route has a query schema takes an optional `query` argument: an object with that schema's keys. Its JSON Schema comes from the route's query schema (input side), like `body`.
- The envelope checks only that `query` is an object of strings with no unknown keys. The values reach the route as URL search parameters, unparsed, so the route's own validation and error codes apply, as for `body`.
- A route that pages (`media.list`) answers `nextCursor`. The tool returns it as is, and the agent passes it back as `query.cursor` (ADR-0072's pagination rule).
- `posts.list` is bounded by its own limits (42 days or 100 drafts, at most 500 posts). The 512 KiB result cap still applies, and a larger answer is `payload_too_large`, never truncated.

**Untrusted text** keeps ADR-0030's envelope:

- `list_posts` wraps each post's `title`, `excerpt` and tag `name`s with source `post`. The excerpt is post text. ADR-0072 says the post tools return a post's status without its text; `list_posts` is an exception beside `preview_post`, because an agent planning a week needs to tell its posts apart. Tag names are wrapped because an API key can create tags (`tags.create`).
- `list_media` wraps `altText` with source `post`. Members or API keys write alt text (`media.update`), it can be pasted, and it goes into posts, so it is wrapped as saved texts are (ADR-0072).
- `reschedule_post` and `unschedule_post` return the post status through the same presenter as the other post tools (`postStatus`): ids, version, the wrapped title, schedule and destination states, without the post's text.
- `get_channel_queue` and `get_channel_metrics` return times and numbers only.

**Annotations:** the four reads get `readOnlyHint: true`. `reschedule_post` and `unschedule_post` get `readOnlyHint: false`, `destructiveHint: false` (set explicitly, as for every write today, since MCP clients assume a write without the hint is destructive) and `idempotentHint: true`, because a person or the key can schedule the post again. `cancel_scheduled_post` stays the only destructive tool.

**Descriptions say what the routes do now:**

- `schedule_approved_post` says that a post needs a person's approval, or the key needs a live standing approval for each channel and a scheduled time inside its window and cap. It also says that `mode: "queue"` takes the channel's next free slots.
- `reschedule_post` says that a move goes through the same approval or standing-approval checks as scheduling, and that moving a post another key scheduled under its standing approval ends that cover: those destinations go back to draft instead of moving, and the call still succeeds (ADR-0084).
- `list_posts` says that `posts.list` doesn't page: a range answered with `truncated: true`, or a result over 512 KiB, needs a narrower `from` and `to`; a draft list with `truncated: true` holds the newest `limit` posts (default 50, at most 100), so the agent raises `limit` first and then narrows with `tag`, `brand` or `group`.
- `unschedule_post` says that the post goes back to draft.

**Media upload stays REST only.** `media.upload` takes the image as base64 in JSON. A model would have to write the whole file into the tool arguments, and the MCP body stays capped at 1 MiB (ADR-0072). An agent that has files uses the REST route with the same key. An agent that has links uses `add_media_from_url`.

## Options considered

- **Chosen:** six tools over existing routes, plus query passthrough.
- Rejected: an `upload_media` tool with a raised MCP body limit. Language-model agents can't send megabytes of base64 as tool arguments. Raising the limit would widen the surface of the endpoint for scripted clients that can call REST anyway.
- Rejected: an `add_to_queue` tool. It would duplicate `schedule_approved_post` with `mode: "queue"`.
- Rejected: a generic `call_route` tool. It would expose the whole API under one name, so `tools/list` could no longer show what a key may do.
- Rejected: tag tools. Tags help people filter. An agent reads its posts through `list_posts`, and `brand` and `group` filters already narrow it. Add them when an agent needs them.

## Consequences

- An agent on MCP can plan a week: read what is scheduled, find free queue slots, reuse library media, move its own posts and read the result. It does all of this inside the same approval and standing-approval checks as REST.
- `tools/list` grows from 13 to 19 tools, and its snapshot test changes with it.
- `tools/list` shows a tool from the key's scopes and its sponsor's role, not its resource access (ADR-0072). So a restricted key sees `list_media` although `media.list` refuses it (`forbidden`), and a key without `groups:read` gets 403 from `list_posts` with `query.group`. Both come back as the route's error.
- The [Security](../architecture/06-security.md) chapter lists the 19 tools and drops the "no query schema" limit.
- Revisit when: an agent needs tags or saved-text writes, a tool needs its own media upload path (for example a signed upload link), or MCP OAuth (Phase 3) changes who can call.
