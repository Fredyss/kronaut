---
id: TASK-020
prd: PRD-006
title: Read a channel's queue and move or unschedule a post over MCP, proven by an agent run
kind: logic
depends_on:
  - TASK-019
touches:
  - apps/server/src/actors/mcp/catalog.ts
  - apps/server/src/actors/mcp/catalog.test.ts
  - apps/server/src/actors/mcp/tools-list.test.ts
  - apps/server/src/actors/mcp/mcp.db.test.ts
  - apps/server/src/actors/mcp/__snapshots__/tools-list.test.ts.snap
  - apps/server/src/actors/mcp/moves.db.test.ts
  - apps/server/src/actors/mcp/agent-run.db.test.ts
interface:
  - module: apps/server/src/actors/mcp/catalog.ts
    change: modify
    signature: "TOOL_DEFINITIONS gains get_channel_queue (channels.queue, keyed none, readOnly), reschedule_post (posts.reschedule, keyed required) and unschedule_post (posts.unschedule, keyed required), in the PRD-006 order; schedule_approved_post's description becomes the PRD-006 text"
acceptance:
  - 'tools/list lists the 19 tools in the PRD-006 order with the PRD-006 descriptions, schedule_approved_post''s new one included; reschedule_post and unschedule_post have readOnlyHint false, destructiveHint false and idempotentHint true; get_channel_queue has readOnlyHint true; cancel_scheduled_post is the only tool with destructiveHint true; the committed tools/list snapshot matches.'
  - 'get_channel_queue with a channel that has queue slots returns timezone, slots and upcoming as GET /channels/<channelId>/queue does; a channel of another workspace answers not_found.'
  - 'reschedule_post moves a scheduled, approved post to a new time and returns its status with the new scheduledAt; without idempotencyKey it answers idempotency_key_required; the same key sent again replays the first result; a stale expectedVersion answers version_conflict and the post keeps its old time.'
  - 'unschedule_post takes a scheduled post back to draft and returns its status with the destination in draft; without idempotencyKey it answers idempotency_key_required.'
  - 'Agent run (agent-run.db.test.ts), with MCP calls only for the key (a person approves over REST, and the test runs the publish task): the key reads get_brand_context, list_channels and get_channel_queue, takes a ready image''s id from list_media, drafts with draft_campaign, gets valid true from validate_draft and calls request_approval; after the approval it calls schedule_approved_post, finds the post in list_posts over the next 7 days and moves it with reschedule_post; after runPublish against the fake provider, get_publish_status shows the destination published with a remoteUrl and get_post_metrics answers without an error. A second run under a live standing approval for the key and the channel skips request_approval and also ends published. `pnpm check` passes.'
if_unsure:
  - Use the helpers in actors/mcp/testing.ts and the fixtures of flow/posts/testing.ts; never copy them.
  - Grant the standing approval the way apps/server/src/actors/standing-approvals/standing.db.test.ts does (owner REST call, policy as there).
  - For the approval run use setPolicy and addMember/decided from steps/approvals/testing.ts as mcp.db.test.ts does.
  - "Run the publish the way apps/server/src/steps/tags/tags.db.test.ts does: set the destination's run_at to now() - 1 second as owner/SYSTEM, script fake with { kind: 'publish', remoteId, url } (a url, as steps/publish/chain.db.test.ts does, so remoteUrl is set), then publishDeps and runPublish. This is test setup, not a call by the key."
  - Each new test file declares its own scope list with exactly the scopes its tools need (the agent run needs brands:read, channels:read, media:read, posts:read, posts:draft, posts:submit, posts:schedule and analytics:read).
  - Set queue slots on accountA with the owner's REST call, as steps/queue/queue.db.test.ts putQueue does. In moves.db.test.ts compare get_channel_queue with REST; in the agent run assert only that it answers without an error and lists the slots.
  - For the reschedule, assert that scheduleLocal equals the new local time and that scheduledAt changed and equals the same post's GET posts/<id>; check the replay with toEqual on structuredContent.
  - "Give each moves.db.test.ts case its own post, through a file-local approval-then-schedule helper; agent-run.db.test.ts has its own local helper, and testing.ts stays unchanged."
  - "Compute const local = inMinutes(180) once, and compare scheduleLocal with Temporal.PlainDateTime.from(local).toString(), as flow/posts/schedule/schedule.db.test.ts does."
  - "Split the agent run into file-local helpers (for example planAndDraft, scheduleFindMove, publishAndCheck) that both runs call, so no function passes Biome's 60 lines; the first run adds request_approval and the person's approval."
  - "Queue slots: [1, '09:00'] and [4, '15:00'] in TZ, through PUT channels/<accountA>/queue."
  - Schedule with mode instant at inMinutes(120) and reschedule to inMinutes(180); don't assert that both fall on the same day (the cap of 3 covers both either way).
  - The get_channel_queue checks and the reschedule/unschedule checks go in moves.db.test.ts; build the other workspace's channel with provisionTestWorkspace and insertAccount, as mcp.db.test.ts does.
  - "In moves.db.test.ts, get a scheduled, approved post through the same path as the agent run: setPolicy required, request_approval, decided by a member, then schedule_approved_post."
  - "The second agent run uses the same key as the first. Before the grant, call setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true }), as standing.db.test.ts's beforeEach does; agent content still needs an approval or a standing approval. Find the key's public grant id with one short lookup of the newest access_grants row after insertGrant, written once in agent-run.db.test.ts."
  - The second run repeats the first run's steps without request_approval and the person's approval.
  - In mcp.db.test.ts change only the tools/list counts and expected name lists that grow by the three tools (get_channel_queue is visible to a contributor, the two moves follow posts:schedule).
  - The tool definitions keep the shape of the existing ones (present postStatus, output fixed(PostStatusResult) for the two moves; asIs and routeResult for the queue).
  - The red phase leaves __snapshots__/tools-list.test.ts.snap alone, because the guard does not count it as a test file. The green phase updates it with pnpm exec vitest run -u apps/server/src/actors/mcp/tools-list.test.ts and checks the diff shows only the three new tools and the schedule_approved_post description.
out_of_scope:
  - Any change to the posts.reschedule, posts.unschedule, posts.schedule or channels.queue routes.
  - "An add-to-queue tool (ADR-0086: schedule_approved_post with mode queue)."
  - Changing any other tool's description.
dependencies_allowed: false
---

# TASK-020: Read a channel's queue and move or unschedule a post over MCP, proven by an agent run

## Context

[PRD-006](../PRD-006-mcp-planning-tools.md) Behaviour 5–11; [ADR-0086](../../adr/0086-mcp-planning-tools.md). With these three tools the MCP set is complete. The agent-run test proves that Outcome 1's path works through MCP on every check.

## Behaviour

- `get_channel_queue` shows the queue slots that `schedule_approved_post` with `mode: "queue"` takes.
- `reschedule_post` and `unschedule_post` run their routes, inside the same approval and standing-approval checks as scheduling.
- `schedule_approved_post` says that a standing approval also lets a key schedule.

## Notes

- Both move routes are idempotent routes (`idempotency: true`), so the tools are ★.
- The agent run is the DB-level proof of Outcome 1. The live run on two networks stays a manual test.
