---
id: TASK-018
prd: PRD-006
title: Pass a tool's query to its route, and list posts over MCP
kind: logic
depends_on: []
touches:
  - apps/server/src/base/http/request.ts
  - apps/server/src/base/http/pipeline/dispatch.ts
  - apps/server/src/base/http/pipeline/dispatch.test.ts
  - apps/server/src/actors/mcp/tool.ts
  - apps/server/src/actors/mcp/brand-context.ts
  - apps/server/src/actors/mcp/server.ts
  - apps/server/src/actors/mcp/routes.ts
  - apps/server/src/actors/mcp/catalog.ts
  - apps/server/src/actors/mcp/present.ts
  - apps/server/src/actors/mcp/results.ts
  - apps/server/src/actors/mcp/catalog.test.ts
  - apps/server/src/actors/mcp/server.test.ts
  - apps/server/src/actors/mcp/tools-list.test.ts
  - apps/server/src/actors/mcp/__snapshots__/tools-list.test.ts.snap
  - apps/server/src/actors/mcp/testing.ts
  - apps/server/src/actors/mcp/mcp.db.test.ts
  - apps/server/src/actors/mcp/list-posts.db.test.ts
interface:
  - module: apps/server/src/base/http/request.ts
    change: modify
    signature: "export interface RouteCall { readonly route: Route; readonly params: Readonly<Record<string, string>>; readonly query?: Readonly<Record<string, string>>; readonly body?: unknown; readonly idempotencyKey?: string; readonly idempotencyRetentionMs?: number; readonly via?: Via }"
  - module: apps/server/src/actors/mcp/tool.ts
    change: modify
    signature: "export interface ToolArgs { readonly params: Readonly<Record<string, string>>; readonly query: Readonly<Record<string, string>> | undefined; readonly body: unknown; readonly idempotencyKey: string | undefined }"
  - module: apps/server/src/actors/mcp/results.ts
    change: add
    signature: "export function postListResult(response: z.ZodType): ResultSchema"
  - module: apps/server/src/actors/mcp/present.ts
    change: add
    signature: "export function postList(body: unknown): unknown"
  - module: apps/server/src/actors/mcp/testing.ts
    change: add
    signature: "export interface ToolResult { readonly isError?: boolean; readonly structuredContent: Record<string, unknown>; readonly content: readonly { readonly text: string }[] } ; export function rpc(auth: Auth, method: string, params: object, extra?: Record<string, string>): Promise<Response> ; export function listTools(auth: Auth): Promise<string[]> ; export function callTool(auth: Auth, name: string, args: object): Promise<ToolResult> ; export function codeOf(result: ToolResult): string | undefined ; export function detailsOf(result: ToolResult): unknown ; export function mcpUrl(ws?: string): string ; export function headersFor(auth: Auth): Record<string, string> ; export function foreignPost(): Promise<{ readonly workspaceId: string; readonly post: PostDto }>"
acceptance:
  - 'dispatchRoute with a RouteCall that has query { from: "a b", tag: "x&y=z" } sends the inner request to the route path with exactly those two search parameters, each value encoded so the route reads them back unchanged; a RouteCall without query sends a URL with no search part.'
  - 'tools/list shows list_posts (route posts.list, scope posts:read, keyed none, readOnlyHint true) right after get_post_metrics, with the PRD-006 description; its inputSchema has an optional query object property whose properties are the posts.list query keys (from, to, unscheduled, limit, tag, brand, group), each a string; tools whose route has no query schema have no query property; the committed tools/list snapshot is updated to match.'
  - 'Calling list_posts with query { from, to } over a range that holds a post the key may read returns items and truncated as GET /posts with the same parameters does, with each item''s title (when not null), excerpt and each tags[].name as { untrusted: true, source: "post", text }; query { unscheduled: "true", limit: "1" } returns at most one draft; a post of another workspace is never listed.'
  - 'Without calling the route, the tool error invalid_request comes back for: a query key posts.list does not know (one detail with path arguments.query and code unrecognized_keys); a query value that is not a string (path arguments.query.<key>); query: null (path arguments.query); a query sent to a tool without a query schema, such as get_publish_status (path arguments, code unrecognized_keys, as any unknown argument today). A 50-day range reaches the route and returns its unprocessable (422 over REST) with details [{ path query.to, code range_too_large }], as REST does; query: {} behaves like no query.'
  - 'The existing MCP DB tests use the helpers in actors/mcp/testing.ts and still pass, with only their tools/list counts and expected name lists grown by list_posts (a key with posts:read sees it); the error details of the 13 existing tools do not change; `pnpm check` passes.'
if_unsure:
  - Build the search part with URLSearchParams on the inner URL in dispatch.ts innerRequest; keep the check that the pathname is the route path.
  - In tool.ts, add query to inputShape (route.query, optional) and to envelopeShape (z.strictObject of the query schema's keys, each z.string().optional(), the whole object optional) only when route.query is defined; toolArgs copies parsed.query; buildTool drops its query-schema throw and keeps the others.
  - routes.ts invoker passes args.query to ctx.dispatch only when it is defined.
  - postListResult extends the route response's items element (as channelsResult does with itemsElement) with title UntrustedText.nullable(), excerpt UntrustedText and tags as the route's tag element with name UntrustedText, and keeps truncated.
  - postList wraps with maybeUntrusted('post', title), untrusted('post', excerpt) and untrusted('post', tag.name).
  - Move mcpUrl, headersFor, rpc, listTools, callTool and codeOf out of mcp.db.test.ts into testing.ts unchanged; testing.ts imports app, BASE, workspaceId and Auth from ../../flow/posts/testing.ts; detailsOf returns the parsed error's details.
  - The red phase leaves __snapshots__/tools-list.test.ts.snap alone, because the guard does not count it as a test file. The green phase updates it with pnpm exec vitest run -u apps/server/src/actors/mcp/tools-list.test.ts once the new tool's schema is final, and checks the diff shows only list_posts and nothing else.
  - The module-level serial counter moves with rpc into testing.ts. foreignPost provisions a second workspace with one account and one draft by the owner (the steps of mcp.db.test.ts's beforeAll), and both mcp.db.test.ts and list-posts.db.test.ts use it.
  - list-posts.db.test.ts covers the PRD Testing list only: the normal answer, the untrusted wrapping, one route error (range_too_large) and TEN-01. Leave the SEC-01 test in mcp.db.test.ts as it is.
  - In server.test.ts, give callWith the tool and its arguments as parameters, and use a local ToolDefinition (asIs, routeResult) on a fixture route with query z.object({ from: z.string().optional() }).
  - In tools-list.test.ts the tool count becomes 14 and the readOnlyHint count 8, with the snapshot.
  - The inputSchema query property may be an open object (the route's ListQuery is a plain z.object); the envelope still refuses unknown keys. Don't make the route schema strict.
  - "For the range case, schedule one post with the exported scheduled() helper of flow/posts/testing.ts (mode instant, inMinutes(120)) and query a from/to range around it; don't copy list.db.test.ts's placeAt."
  - "For the untrusted wrapping, create one post with a title and one tag (tags.create, then attach as steps/tags/post-tags.ts does) and assert title, excerpt and tag name are wrapped; a post without a title keeps title null."
  - "The testing.ts import list is a minimum: import what foreignPost needs (db, ownerAuth, insertAccount, draft, provisionTestWorkspace, requestAs); testing files are exempt from the feature-import rule."
  - "callWith's signature is callWith(tool, args, reply, timeoutMs?); the existing tests pass get_post_metrics and { postId: 'post_x' }."
  - server.ts keeps its issue mapping (path arguments plus the Zod issue path); don't change how unknown keys are reported.
  - "brand-context.ts NO_ARGS gains query: undefined, and nothing else changes there; catalog.ts importThenRead passes query: undefined to media.import_get."
  - detailsOf mirrors codeOf: it asserts isError true, then returns the parsed error's details.
  - The envelope unit tests for query shapes go in server.test.ts, with a small defineRoute fixture that has a query schema.
  - list-posts.db.test.ts sets up only what it needs (database, startPosts, one key, foreignPost() for TEN-01); don't copy mcp.db.test.ts's beforeAll as a block.
  - The catalog test's frozen-names test becomes the ADR-0030 names followed by the ADR-0086 names added so far.
out_of_scope:
  - The other five ADR-0086 tools (TASK-019, TASK-020).
  - Any change to posts.list or another route.
  - Paging or reshaping posts.list's answer.
  - Changing the descriptions of the existing tools.
dependencies_allowed: false
---

# TASK-018: Pass a tool's query to its route, and list posts over MCP

## Context

[PRD-006](../PRD-006-mcp-planning-tools.md) Behaviour 1, 2, 8–10; [ADR-0086](../../adr/0086-mcp-planning-tools.md). ADR-0072 refused a tool route with a query schema at startup. ADR-0086 replaces that with passthrough: an optional `query` object of strings, sent to the route as search parameters and validated there.

## Behaviour

- `ctx.dispatch` carries a query to the inner request.
- A tool on a route with a query schema accepts `query`, checked only for shape.
- `list_posts` runs `posts.list` and wraps post titles and excerpts as untrusted.

## Notes

- `posts.list` validates its own query (`flow/posts/read/list-filter.ts`): a range needs both `from` and `to`, or `unscheduled: "true"`.
- `apps/server/src/actors/mcp/testing.ts` matches the `**/testing.ts` test glob.
