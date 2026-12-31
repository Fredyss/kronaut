# Scheduling flow

Which way imports run between the server folders that carry a post from draft to published, and where new code goes. Read it before adding a planning tool or moving code in `posts`, `queue`, `series`, `approvals`, `approval-policy` or `publish`.

**Status:** done. `pnpm check` keeps the server folders free of loops and in tier order. [Code structure](13-code-structure.md) holds the general rules; this chapter applies them to one flow. The [history](#history) note says how the folders got here.

## The flow

```text
draft ──> pick a time ──> freeze ──> approval ──> scheduled ──> publish ──> analytics
           (queue)        (posts)   (approvals)                 (publish)
                             ^
                             └── series, evergreen and RSS autopost re-enter here, acting as the
                                 post's owner, through flow/posts/owner/turn.ts
```

## Direction

Each tier imports only tiers below it. Folders in one tier don't import each other (checked by [`tools/lint/tier-order.ts`](../../tools/lint/tier-order.ts) on production value imports; a `src` root file counts as above tier 1). Each feature folder sits in the folder of its tier, as `apps/server/src/<tier folder>/<feature>/`, so the tree shows the direction. A new feature goes into its tier folder; a new tier goes into this table and [`tools/lint/folders.ts`](../../tools/lint/folders.ts) in the same PR.

| Tier | Tier folder | Features | Owns |
|---|---|---|---|
| Broker | `broker/` | `webhooks`, `links`, `channels`, `analytics`, `audience`, `meta`, `publish`, `upkeep` | The actions of the credential broker ([PRD-010](../specs/PRD-010-credential-broker.md)); only `start-broker.ts` imports it |
| Broker steps | `broker-steps/` | `network`, `refresh`, `shorten`, `wipe` | What several broker actions share |
| 1. Actors | `actors/` | `series`, `evergreen`, `post-import`, `rss-feeds`, `destinations`, `media`, `meta`, `mcp`, `cli`, `system`, `standing-approvals`, `onboarding`, `workspace-export`, `workspace-deletion`, `audience` | Whatever drives or reads posts from outside the editing flow, including RSS autopost, the MCP tools, standing approvals, the first-run progress read, the workspace export, the routes and jobs that delete a workspace, and the routes for comments from the networks |
| 2. Flow | `flow/` | `posts`, `workspace-deletion` | Drafts, edits, freeze, scheduling, opening an approval request, starting a series; closing a workspace, the undo, stopping its posts and the final delete |
| 3. Steps | `steps/` | `approvals`, `queue`, `tags`, `brands`, `groups`, `saved-texts`, `publish` | One step each: decisions and bindings, free slots, labels, brands, account groups, reusable text, the destination state machine and worker |
| 4. Records | `records/` | `analytics`, `notifications`, `media-imports`, `short-links`, `sends`, `frozen-content`, `original-availability`, `audience` | What the steps record, how the app reads the send records, the link imports that media and RSS autopost start, the short links the publish worker swaps in, and the frozen content with its proof (the content hash and its version) that the freeze, approvals and the claim compare, whether a medium's file is still there and which posts use it, and the comments from the networks: what a read stores, when the next one is due and the one function that empties a comment |
| 5. Policy | `policy/` | `approval-policy` | The approval rules that scheduling, decisions, the claim and notifications read, and in `scheduling-permission/` the scheduling permission: one check before the freeze, one after it, and the claim's two checks |
| 6. Access | `access/` | `post-access`, `audit`, `channels` | Locks, versions, scope units, list reads, audit rows, channel lookups |
| 7. Identity and events | `identity/` | `auth`, `webhooks` | Sessions and webhook events |
| 8. Infrastructure | `infrastructure/` | `jobs`, `credentials`, `quota`, `review-link`, `deletion-log`, `exports` | Job queue and locks, cron task names, the walk through every workspace, the deletion log, ending exports that hold erased data, credential storage, rate windows, whether a review link is usable now and the link-then-session lock order |
| Base | `base/` | `broker`, `http`, `config`, `crypto`, `providers`, `workspaces`, plus `@kronaut/core` | The interface to the broker, request helpers, configuration, purpose keys and token hashing, the provider registry, whether a workspace is open and its lock, pure domain and time |

`http` is base only: every tier imports its helpers, and it imports no feature. `api-routes.ts`, which mounts the features, sits in the `src` root, and auth's sign-in step (`identity/auth/authenticate.ts`, `identity/auth/session-guard.ts`) is passed in by the wiring through `HttpDeps`. The loop check keeps each `src` root file as its own node, so a loop through one of them fails too.

`publish` already never imports `posts`. That stays: the worker knows destinations, not the editing flow.

## Where new code goes

- **It creates or schedules posts** (CSV import, RSS autopost): a new folder in `actors/`, tier 1. One that acts within a member's request, like `post-import`, calls `scheduleLocked` or `openApprovalRequest` as that member. One that acts later on its own, like `evergreen`, schedules as the owner through `flow/posts/owner/turn.ts`.
- **It changes who may schedule or publish** (a new approval source, such as a standing approval for an agent or a review link): `policy/approval-policy/scheduling-permission/`. Every scheduling flow and the claim read its verdicts, so a new source is one change there.
- **Scheduling consults it** (a new rule on times or content): a module in tier 3 or 5 with no import of `posts`, which `flow/posts/schedule/` calls.
- **It reshapes a draft** (signatures, templates): `flow/posts/draft/`, or its own folder below `posts` if it needs its own routes and tables.
- **It goes through every workspace:** `visitWorkspaces` in `infrastructure/jobs/workspace-sweep.ts`. It must say whether it skips or visits a closed one; there is no default.
- **It acts later, on its own, in a workspace:** `lockOpen` from `base/workspaces/open.ts` comes first in its transaction, and it ends without a change when the workspace is closed.
- **It reads or locks a post for another feature:** `post-access`.

Every time and approval decision keeps going through `scheduleLocked` or `openApprovalRequest`, so a new entry point inherits freeze, binding and the audit trail. `authorizeSchedule` in `flow/posts/schedule/permission.ts` runs the before-freeze check of the scheduling permission; `scheduleLocked` runs the after-freeze check and turns its verdict into today's errors. An owner acting on its own (a series step, an evergreen copy, an RSS autopost item) goes through `flow/posts/owner/turn.ts`, the only way other features reach `owner-schedule.ts` (`owner.ts` still gives them `ownerActing`, `actAs` and `OwnerLost`):
- `openTurn` locks the post, reads its scope units, checks that the owner may still schedule and sets `app.actor` to the owner. It throws `OwnerLost` when the owner may not.
- `takeTurn` decides what the owner does now:
  - It first refuses a post on a channel no job may schedule to, with `preflight_failed`: manual-only or no-repeat for a repeat (series, evergreen), manual-only for an RSS feed ([ADR-0064](../adr/0064-manual-only-providers.md), [ADR-0066](../adr/0066-no-repeat-providers.md)).
  - A request someone rejected, withdrew or voided leaves the post alone; a person follows it up.
  - An approved request: schedule.
  - No request yet: ask for one when the before-freeze check needs an approval or an agent ever wrote in the post (`agent_dirty`), otherwise schedule.
  - Scheduling falls back to a request when it still needs approval. It keeps a savepoint around the attempt, because whether the frozen content counts as agent-written is only known after the freeze writes ([ADR-0012](../adr/0012-agent-authorship-derived-in-the-database.md)); the CSV import does the same per row.
- `resumeTurn` is the follow-up of a job that already asked: it acts only once the newest request is approved, then as `takeTurn`.

## What stays

- **Lock order:** the workspace row, where a run or the deletion takes it, comes before everything except a person's session and the memberships. Then the post comes first, then its destinations or approval request. Moving a function doesn't change the order it locks in.
- **`transition` stays in `publish`.** It writes notifications, and `notifications` reads through `post-access`, so moving it down would rebuild the loop.
- **`schedulerPrincipal` stays in `publish/principal.ts`,** and `bindingColumns` in `approvals/binding.ts`. The claim binds the scheduler and passes it to the scheduling permission, which re-checks the approval.
- **`posts` stays one folder with sub-domains.** It reached 30 source files during the moves, over the 25-file limit in [Code structure](13-code-structure.md), so it was split by sub-domain: `draft/`, `read/`, `schedule/` (time, freeze, approval request, series start) and `owner/` (the seam for series and evergreen), with `routes.ts`, `deps.ts` and `testing.ts` left in the root.

## Rejected

- **A new `scheduling` folder for the flow:** it moves far more files, and `posts` would be left holding little beyond CRUD. A subfolder of `posts` can get there later.
- **Events or injected callbacks between folders:** a dependency hidden at runtime is harder to follow, and there's no outbox for it ([Stack](01-stack.md)). The one exception is `WorkspaceFiles`: the final delete in `flow/workspace-deletion` must remove media and exports, whose files belong to two folders above it, so `cron.ts` passes it one `removePage` from each, which runs inside the final delete's transaction.
- **Barrels per feature:** a simulation gives a cycle across 129 of 241 server files.
- **Keeping only the file-level check:** folders would keep mixing rules and flows, so new tools would have no clear home.

## History

This section is history. The paths it names in old PRs and commits are gone; use the current homes below and don't recreate the old files.

- **Before:** measured at `e58af2a`, files had no import cycle, but 11 server folders formed one folder loop. Generic helpers sat in `posts`, row access was split between `posts` and `publish`, and `series` and `approvals` each held rules below scheduling and flows above it.
- **Fix:** five behaviour-preserving PRs, each with the route snapshot and OpenAPI output unchanged. The last added the folder-cycle check in `tools/lint/structure.test.ts`.
- **Current homes of what moved:**
  - request helpers (`params.ts`, `unprocessable`, `iso`, `issueDetails`): `base/http/`
  - time helpers (`resolveLocal`, `scheduleAt`, `Schedule`, `TzResolution`): `@kronaut/core`
  - post locks, versions and scope units (`lock.ts`, `locks.ts`, `units.ts`, `reads.ts`): `access/post-access/`
  - audit rows: `access/audit/`
  - the approval request, series start and repeat rule: `flow/posts/schedule/` (`approval-request.ts`, `series-start.ts`, `repeat.ts`)
  - the approval policy, its store and routes: `policy/approval-policy/`
  - instance admins: `identity/auth/instance-admins.ts`
  - mounting the features: `apps/server/src/api-routes.ts`

## Out of scope

The web folders have their own chapter, [Web structure](15-web-structure.md).
