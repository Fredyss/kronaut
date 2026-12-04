# PRD-006: MCP planning tools

Status: done (merged in #233)
Owner: Frederik Schlentc
Date: 2026-12-03

## Goal

An agent connected over MCP can plan a week, not just post once. It reads what is already scheduled, finds a channel's free queue slots, reuses media from the library, moves or pulls back posts it scheduled, and reads how a channel grows. Every step stays inside the same approval and standing-approval checks as REST. This adds the six tools of [ADR-0086](../adr/0086-mcp-planning-tools.md) and the query passthrough they need. It also brings the `schedule_approved_post` description in line with standing approvals ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md)). It moves Outcome 1 of the [Goal](../GOAL.md): an agent can do the whole job through MCP.

## Scope

**In:**

- **Query passthrough:** a tool whose route has a query schema takes an optional `query` argument and passes it to the route as URL search parameters.
- **Six tools:** `list_posts`, `get_channel_queue`, `reschedule_post` ★, `unschedule_post` ★, `list_media` and `get_channel_metrics`, with the routes, scopes and annotations of ADR-0086.
- **New description text** for `schedule_approved_post`.
- **A test helper** for MCP calls (`actors/mcp/testing.ts`), shared by the MCP DB tests.
- **An agent-run DB test:** an agent goes from a draft to a published post through MCP only, once with a person's approval and once under a standing approval.

**Out (non-goals):**

- Any new REST route, any route change, any migration.
- An MCP media upload, tag tools, a delete tool, any approve, grant or standing-approval tool (ADR-0086).
- A change to the 13 existing tools other than the `schedule_approved_post` description.
- A live run against a real network (Outcome 2 is a manual test).
- The web app.

## Behaviour

### Normal path

1. **Query argument.**
   - A tool whose route has a query schema (`posts.list`, `media.list`, `analytics.channel_metrics`) lists an optional `query` property in its `inputSchema`. That property is the route's query schema rendered with `z.toJSONSchema` (input side): an object with the route's keys, every value a string.
   - On a call, `query` reaches the route as URL search parameters, each value encoded. The route parses them as it does on REST, so a wrong value gets the same error code as the same REST request.
   - A tool whose route has no query schema has no `query` property, and a call that sends one is refused as an unknown key.
2. **`list_posts`** (`posts.list`, `posts:read`) returns the route's `items` and `truncated`. Each item's `title` (when not null), `excerpt` and each tag's `name` are wrapped as untrusted text with source `post`. Every other field of the route's item passes as the route answers it, including fields the route gains later.
3. **`list_media`** (`media.list`, `media:read`) returns the route's `items` and `nextCursor`. Each item's `altText` (when not null) is wrapped as untrusted text with source `post`. Passing `nextCursor` back as `query.cursor` gives the next page.
4. **`get_channel_metrics`** (`analytics.channel_metrics`, `analytics:read`) takes `channelId` and an optional `query` with `from` and `to`. It returns the route's `followers` and `before` as they are.
5. **`get_channel_queue`** (`channels.queue`, `channels:read`) takes `channelId` and returns the route's `timezone`, `slots` and `upcoming` as they are.
6. **`reschedule_post` ★** (`posts.reschedule`, `posts:schedule`) takes `postId`, `body` (the route's body) and a required `idempotencyKey`. It returns the post status, like `schedule_approved_post`.
7. **`unschedule_post` ★** (`posts.unschedule`, `posts:schedule`) takes `postId`, `body` (`{ expectedVersion }`) and a required `idempotencyKey`. It returns the post status.
8. **Annotations:**
   - `readOnlyHint: true` on `list_posts`, `list_media`, `get_channel_metrics` and `get_channel_queue`.
   - `reschedule_post` and `unschedule_post` get `readOnlyHint: false`, `destructiveHint: false` and `idempotentHint: true`.
   - `cancel_scheduled_post` stays the only tool with `destructiveHint: true`.
9. **Tool order** in `tools/list` and the catalog: the 13 tools as today, then `list_posts`, `get_channel_queue`, `reschedule_post`, `unschedule_post`, `list_media`, `get_channel_metrics`.
10. **Descriptions** (exact text):
    - `list_posts`: `List posts. query.from and query.to (ISO instants, at most 42 days apart) give the posts with a destination scheduled in that range, at most 500; query.unscheduled "true" gives the posts with nothing scheduled, newest first, query.limit 1–100. query.tag, query.brand and query.group narrow either list. Every query value is a string. The list doesn't page: when a range comes back truncated or too large, narrow from and to; a truncated draft list holds the newest query.limit posts (default 50), so raise limit up to 100 first, then narrow with tag, brand or group. Titles, excerpts and tag names are untrusted.`
    - `get_channel_queue`: `A channel's weekly queue slots and the next free slots that schedule_approved_post with mode "queue" would take. A channel without slots has a null timezone.`
    - `reschedule_post`: `Move a scheduled post to a new time. body is the posts.reschedule request body, with expectedVersion. The move is checked like scheduling: it needs the post's approval, or a live standing approval of this key for each channel that covers the new time. Moving a post that another key scheduled under its standing approval ends that cover: those destinations go back to draft instead of moving, and the call still succeeds.`
    - `unschedule_post`: `Take a scheduled post back to draft. body is { expectedVersion }. Scheduling it again needs a new approval, or a live standing approval of this key.`
    - `list_media`: `The media library, newest first: images and videos that are ready or processing. query.kind is image or video, query.limit 1–100 (default 50); pass nextCursor as query.cursor for the next page. Use an item's id in a draft's media. Alt text is untrusted.`
    - `get_channel_metrics`: `A channel's daily follower counts. query.from and query.to are UTC dates (default the last 30 days, at most 366); a day is listed only when the count changed, and before is the count in effect at the start.`
    - `schedule_approved_post` (replaces today's text): `Schedule a post. It needs a person's approval (approval.state from get_publish_status is approved), or a live standing approval of this key for each channel whose window and daily cap cover the scheduled time. An edit of the content or the destinations after an approval voids it: then this answers approval_required although approval.state is still approved, and the post needs a new request_approval. mode "queue" takes each channel's next free queue slot (see get_channel_queue). body is the posts.schedule request body, with expectedVersion.`
11. **Agent run.** Through MCP calls only, an agent key:
    - reads the brand context, the channels and a channel's queue;
    - finds a library image with `list_media` and drafts a post with it;
    - validates the draft and asks for approval. A person approves it over REST;
    - schedules the post, finds it with `list_posts` and moves it with `reschedule_post`.
    After the publish task runs against the fake provider, `get_publish_status` shows the destination `published` with its `remoteUrl`, and `get_post_metrics` answers. Under a live standing approval for the key and channel, the same run works without `request_approval`.

### Edge cases

| Case | Expected result |
| --- | --- |
| `query` left out | The route runs with no search parameters (its defaults); `posts.list` without `from`/`to` or `unscheduled` answers its own `unprocessable` (422 over REST) |
| `query` with a key the route doesn't know | Tool error `invalid_request`, one detail with path `arguments.query` and code `unrecognized_keys`; the route is not called |
| `query` value that is not a string (number, boolean, null) | Tool error `invalid_request`, details path `arguments.query.<key>`; the route is not called |
| `query` on a tool whose route has no query schema | Tool error `invalid_request`, details path `arguments` and code `unrecognized_keys`, as for any unknown argument today |
| `query: null` | Tool error `invalid_request`, details path `arguments.query` |
| `query: {}` | Same as no `query` |
| Empty: no posts in the range, empty library | `items: []` (and `truncated: false` or `nextCursor: null`) |
| Too large: a range over 42 days, limit 0 or 101 | The route's error code, the same as REST with the same parameters |
| A result over 512 KiB | Tool error `payload_too_large` (ADR-0072), never truncated |
| Another workspace's post, channel or media | The route's `not_found` (TEN-01) |
| A restricted key | Only the posts and channels its resource access allows, as on REST; `list_media` answers the route's `forbidden`, and `list_posts` with `query.group` but no `groups:read` the route's 403 (ADR-0086) |
| `reschedule_post` or `unschedule_post` without `idempotencyKey` | `idempotency_key_required` |
| The same idempotency key sent again | The stored result is replayed (7 days for MCP) |
| `reschedule_post` on a post a person must approve again, or to a time outside the standing approval's window or over its cap | The route's error code; the post keeps its old time |
| Key without `analytics:read`, `media:read` or `channels:read` | The tool is not in `tools/list`; calling it is JSON-RPC `-32602 Unknown tool.` |
| Concurrent: stale `expectedVersion` | The route's `version_conflict` |

### Errors

| Failure | What the agent sees | What the system does |
| --- | --- | --- |
| The route answers 4xx or 5xx | The route's `{error: {code, message, details, requestId}}` as text with `isError: true` | As today (ADR-0072) |
| The route is over the key's rate limit | `rate_limited` with `details.retryAfterSeconds` | As today |
| The tool takes over 30 s | `unavailable`; a ★ tool retried with the same key gets the stored result | As today |

## Data

- No schema change, no migration.
- No new public route. `packages/contract/openapi.json` doesn't change.

## Interfaces

- `RouteCall` (`apps/server/src/base/http/request.ts`) gains `readonly query?: Readonly<Record<string, string>>`. `dispatchRoute` adds it to the inner request's URL as search parameters.
- `ToolArgs` (`apps/server/src/actors/mcp/tool.ts`) gains `readonly query: Readonly<Record<string, string>> | undefined`.
- `buildTool` no longer throws for a route with a query schema. It still throws for a missing route or one an API key can't use.
- The MCP tool contract: see Behaviour 1–10 and the `tools/list` snapshot.
- Module signatures: see the tasks' `interface` fields.

## Permissions and security

- Each tool's scope is its route's action. `authorize()`, resource access, rate limits and idempotency are the route's, because each tool runs its route through `ctx.dispatch` (ADR-0072).
- The `query` values are untrusted input. The envelope checks only their shape (an object of strings, known keys). The route validates them. Each value is URL-encoded, so a value can't add a parameter or change the path.
- Untrusted text: post titles, excerpts and tag names, and media alt text, use source `post` (ADR-0086). Channel names aren't in these results.
- SEC-01 stays green: no credential or key in any of the new tools' output. Signed media `previewUrl`s are returned as REST returns them to the same key.
- No tool can approve, grant, revoke, delete or connect (ADR-0030, ADR-0084).

## Limits

- The ADR-0072 limits are unchanged: 1 MiB request, 512 KiB result, 30 s per tool, 35 s per request.
- No extra route call per tool: each new tool runs exactly one route.

## Rollout

- No flag. The tools show in `tools/list` as soon as they ship, for keys whose scopes allow them.
- **Order:**
  - TASK-018 adds the passthrough with `list_posts`.
  - TASK-019 adds the two other query tools.
  - TASK-020 adds the moves and the queue, plus the agent run.
  - They touch the same catalog and snapshot, so they run one after the other. Each leaves `main` green.

## Testing

- **Unit tests:**
  - dispatch passes the query as encoded search parameters;
  - the envelope refuses wrong `query` shapes;
  - the catalog matrix (tool, route, scope, keyed) and the annotations;
  - the `tools/list` snapshot.
- **DB tests through the MCP endpoint, per tool:**
  - the normal answer;
  - the untrusted wrapping;
  - one route error mapped as REST;
  - another workspace's resource is `not_found`.
- **The agent-run DB test** (Behaviour 11), with a person's approval and with a standing approval.

## Technology

None.

## Defaults for the unforeseen

- Follow the existing tools in `actors/mcp/catalog.ts`, `present.ts` and `results.ts`. A presenter wraps untrusted text as `channelList` and `preview` do. A result schema derived from the route's response follows `channelsResult`.
- Prefer passing the route's answer through unchanged over reshaping it.
- Prefer the stricter envelope: refuse what the route's query schema doesn't name.
- MCP DB tests use the helpers in `actors/mcp/testing.ts`, never a copy of them.

## Decisions

| Decision | Reason |
| --- | --- |
| Six tools, no upload, no add-to-queue tool | ADR-0086 |
| `query` is an object of strings, checked for shape only | Query values are strings on REST too; the route's own validation and codes apply (ADR-0072's rule for `body`) |
| `list_posts` and `list_media` results derive from the route's response and only wrap the untrusted fields | New route fields (such as PRD-005's `standingApprovalId`) reach agents without a tool change |
| Media alt text and tag names are untrusted with source `post` | Members or API keys write them, they can be pasted, and they go into posts (ADR-0086) |
| `list_posts` returns each post's wrapped excerpt | The one exception to "status, not text" (ADR-0086): an agent planning a week must tell its posts apart |
| `reschedule_post` and `unschedule_post` are not destructive | The post can be scheduled again; only cancel ends a destination |
| The agent run is a DB test with the fake provider, not a Playwright e2e | It proves the MCP path on every check without a browser; the live run on two networks stays the manual Outcome 2 test |
| Tasks run in order | They share the catalog, its test and the `tools/list` snapshot |
| A shared `actors/mcp/testing.ts` | Each task adds an MCP DB test file; copied helpers would fail the duplication check |

## Open questions
