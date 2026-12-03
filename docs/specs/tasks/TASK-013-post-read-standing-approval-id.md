---
id: TASK-013
prd: PRD-005
title: Show each destination's standing approval id in the post and inbox reads
kind: logic
depends_on: []
touches:
  - apps/server/src/flow/posts/read/destinations-read.ts
  - apps/server/src/flow/posts/read/dto.ts
  - apps/server/src/flow/posts/read/list.ts
  - apps/server/src/flow/posts/read/standing-read.db.test.ts
  - apps/server/src/flow/posts/read/list.db.test.ts
  - apps/web/src/views/calendar/grid.test.tsx
  - apps/server/src/actors/destinations/needs-action.ts
  - apps/server/src/actors/destinations/needs-action.db.test.ts
  - packages/contract/openapi.json
  - packages/sdk/src/gen/**
interface:
  - module: apps/server/src/flow/posts/read/dto.ts
    change: modify
    signature: "PostDestinationSchema gains standingApprovalId: z.string().nullable(); PostSummarySchema's destination pick also includes standingApprovalId"
  - module: apps/server/src/actors/destinations/needs-action.ts
    change: modify
    signature: "NeedsActionItemSchema gains standingApprovalId: z.string().nullable()"
acceptance:
  - 'A destination that an API key scheduled under a live standing approval reads, through GET /v1/workspaces/<id>/posts/<postId> and in the matching item of GET /v1/workspaces/<id>/posts, with standingApprovalId equal to the id that standing_approvals.list returns for that standing approval.'
  - 'A blocked destination that kept its standing binding (ADR-0085) shows that standingApprovalId in GET /v1/workspaces/<id>/needs-action, and an item without a binding shows null.'
  - A destination scheduled through a normal approval, and a draft destination, read with standingApprovalId null in GET /posts/<postId> and GET /posts.
  - 'After a person reschedules a destination that was scheduled under a standing approval, GET /posts/<postId> and GET /posts?unscheduled=true show standingApprovalId null for it (it is back in draft with reason approval_voided).'
  - 'packages/contract/openapi.json and packages/sdk/src/gen are regenerated with pnpm gen:api, so the SDK types PostsGetResponse, PostsListResponse and DestinationsNeedsActionResponse carry standingApprovalId: string | null on each destination or item, and `pnpm check` passes.'
if_unsure:
  - Encode the id with encodePublicId('standingApproval', …), as apps/server/src/actors/standing-approvals/store.ts does.
  - Build the test fixtures the way apps/server/src/actors/standing-approvals/standing.db.test.ts does (grant a standing approval, schedule with the key, then read).
  - Show the value to every reader, API keys included (PRD-005 Decisions).
  - Map the column directly; trg_dest_guard (migration 0047) already clears it on every move to draft and keeps it on blocked and on a cancel after an item went out.
  - Every route that returns a full post (PostSchema) gains the field too; that is intended and additive.
  - 'Put every standing case, the needs-action one included, in standing-read.db.test.ts with the copied beforeEach(setPolicy({ mode: ''none'', required_approvals: 1, allow_self_approval: true })); in needs-action.db.test.ts only add standingApprovalId: null to the existing toEqual.'
  - Copy the private fixtures of standing.db.test.ts (newKey, granted, keyPost, scheduleAt, markLive) into the new tests; the blocked case is markLive then a revoke.
  - Existing tests that pin exact keys or whole objects (list.db.test.ts key list, needs-action.db.test.ts toEqual, the typed fixture in grid.test.tsx) gain only standingApprovalId (null in fixtures).
out_of_scope:
  - Any change to scheduling, the claim, the standing approval routes or a migration.
  - Any web production file; the only web change is the fixture field in grid.test.tsx.
dependencies_allowed: false
---

# TASK-013: Show each destination's standing approval id in the post and inbox reads

## Context

The web screens of [PRD-005](../PRD-005-standing-approval-screens.md) must know which destinations are covered by a standing approval, to say so and offer the revoke (ADR-0084). The binding exists as `post_destinations.standing_approval_id` (migration 0047) but no read returns it. The inbox reads `destinations.needs_action`, not the post list, so it gets the field too.

## Behaviour

- Both the single-post read and the list read carry `standingApprovalId` on every destination: the public id, or `null` when the column is null.
- Additive only: no other field changes.

## Notes

- `destinations-read.ts` selects the single-post rows; `list.ts` builds the summaries.
- Run `pnpm gen:api` after the schema change and commit its output; run `pnpm test:db`.
