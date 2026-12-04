---
id: TASK-019
prd: PRD-006
title: List library media and read a channel's metrics over MCP
kind: logic
depends_on:
  - TASK-018
touches:
  - apps/server/src/actors/mcp/catalog.ts
  - apps/server/src/actors/mcp/present.ts
  - apps/server/src/actors/mcp/results.ts
  - apps/server/src/actors/mcp/catalog.test.ts
  - apps/server/src/actors/mcp/tools-list.test.ts
  - apps/server/src/actors/mcp/mcp.db.test.ts
  - apps/server/src/actors/mcp/__snapshots__/tools-list.test.ts.snap
  - apps/server/src/actors/mcp/library-metrics.db.test.ts
interface:
  - module: apps/server/src/actors/mcp/results.ts
    change: add
    signature: "export function mediaListResult(response: z.ZodType): ResultSchema"
  - module: apps/server/src/actors/mcp/present.ts
    change: add
    signature: "export function mediaList(body: unknown): unknown"
acceptance:
  - 'tools/list shows list_media (media.list, media:read, keyed none, readOnlyHint true) and get_channel_metrics (analytics.channel_metrics, analytics:read, keyed none, readOnlyHint true) in the PRD-006 order, with the PRD-006 descriptions; list_media''s query has kind, cursor and limit; get_channel_metrics takes channelId and a query with from and to; the committed tools/list snapshot shows only these two tools as new.'
  - 'list_media returns items and nextCursor as GET /media with the same parameters does, except that altText is wrapped: the inserted image has alt text "Alt" and reads altText { untrusted: true, source: "post", text: "Alt" }, the two fixtures read altText null, and every other field equals the REST item; the library holds readyMedia and processingMedia from flow/posts/testing.ts plus one more ready image the test inserts: with query { limit: "1" } the first call returns the newest item and a nextCursor, and following nextCursor with limit "1" returns the other two one at a time, with no repeats, the last with nextCursor null; query { kind: "video" } returns no items.'
  - 'get_channel_metrics with a channel the key may read returns followers and before as GET /channels/<channelId>/metrics with the same from and to does; a channel of another workspace answers not_found; query { from: "2026-01-02", to: "2026-01-01" } answers unprocessable (422 over REST) with details path query.to and code range_invalid, as REST does.'
  - 'A key without media:read does not see list_media and one without analytics:read does not see get_channel_metrics in tools/list; calling either then is JSON-RPC error -32602 Unknown tool; a restricted key (insertGrant with accounts) that has media:read gets the route''s forbidden from list_media.'
  - '`pnpm check` passes.'
if_unsure:
  - mediaListResult extends the route response's items element with altText UntrustedText.nullable() and keeps nextCursor, like postListResult (TASK-018).
  - mediaList wraps altText with maybeUntrusted('post', altText) and passes every other field unchanged.
  - get_channel_metrics uses present asIs and output routeResult.
  - Use the helpers in actors/mcp/testing.ts and the fixtures of flow/posts/testing.ts (readyMedia, processingMedia, accountA). Keys come from insertGrant({ scopes }) with media:read and analytics:read for the positive cases, and without each scope for criterion 4.
  - Insert the extra ready image inline with one media_assets row through db.withTenant (kind image, state ready, storage_key, sha256, mime, bytes, alt_text 'Alt'); insertMedia in flow/posts/testing.ts is not exported and stays as it is.
  - Insert follower counts directly into account_daily_metrics on accountA in the shape access/channels/retention.db.test.ts uses (owner.withActor(SYSTEM), observed_at, provider, api_version), with at least one row before from so before is not null, and call with explicit from and to.
  - Every key includes posts:read (the MCP endpoint needs it). The negative keys are { posts:read, analytics:read } and { posts:read, media:read }; the restricted key is { posts:read, media:read } with accounts [accountA].
  - Pass a fixed clock to startPosts, so the signed previewUrl in the MCP and REST answers compare exactly: capture Temporal.Now.instant() once at module load and pass () => that instant.
  - Build the other workspace's channel with provisionTestWorkspace (base/http/testing.ts) and insertAccount(name, workspace), as mcp.db.test.ts does.
  - In mcp.db.test.ts change only the tools/list counts and expected name lists that grow by the two tools; in tools-list.test.ts the tool count grows by 2 to 16 and the readOnlyHint count by 2 to 10.
  - "TOOL_DEFINITIONS order after this task: the 13 ADR-0030 tools, then list_posts, list_media, get_channel_metrics. TASK-020 later inserts its tools after list_posts. The frozen-names list in catalog.test.ts follows the same order."
  - "catalog.test.ts MATRIX gains ['list_media','media.list','media:read','none'] and ['get_channel_metrics','analytics.channel_metrics','analytics:read','none']; STARRED does not change."
  - "account_daily_metrics takes the internal account id: decodePublicId('socialAccount', accountA), as insertGrantRow in flow/posts/testing.ts does."
  - "For the other workspace's channel, use foreignPost().post.destinations[0].accountId, so no second slug is needed."
  - Keep library-metrics.db.test.ts's beforeAll minimal and use foreignPost()-style helpers from testing.ts where they fit; testing.ts itself stays unchanged.
  - The red phase leaves __snapshots__/tools-list.test.ts.snap alone, because the guard does not count it as a test file. The green phase updates it with pnpm exec vitest run -u apps/server/src/actors/mcp/tools-list.test.ts and checks the diff shows only the two new tools.
out_of_scope:
  - get_channel_queue, reschedule_post, unschedule_post and the schedule_approved_post description (TASK-020).
  - Any route change; an MCP media upload (ADR-0086).
dependencies_allowed: false
---

# TASK-019: List library media and read a channel's metrics over MCP

## Context

[PRD-006](../PRD-006-mcp-planning-tools.md) Behaviour 3, 4, 8–10; [ADR-0086](../../adr/0086-mcp-planning-tools.md). Both routes take a query, which TASK-018 passes through.

## Behaviour

- `list_media` lists the media library for an agent to reuse in a draft, page by page.
- `get_channel_metrics` reads a channel's follower counts.

## Notes

- `media.list` pages with `cursor` and answers `nextCursor` (`actors/media/library/library-routes.ts`).
- `analytics.channel_metrics` takes UTC dates (`records/analytics/channel-metrics.ts`).
