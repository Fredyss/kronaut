---
id: TASK-017
prd: PRD-005
title: Offer the revoke in the calendar's moved notice
kind: logic
depends_on:
  - TASK-013
  - TASK-014
  - TASK-016
touches:
  - apps/web/src/views/calendar/move.ts
  - apps/web/src/views/calendar/undo.tsx
  - apps/web/src/views/calendar/body.tsx
  - apps/web/src/views/calendar/standing-move.test.tsx
  - tools/lint/feature-imports.json
  - packages/i18n/messages/calendar/en.json
  - packages/i18n/messages/calendar/sk.json
  - packages/i18n/messages/calendar/cs.json
  - packages/i18n/src/paraglide-calendar/**
interface:
  - module: apps/web/src/views/calendar/move.ts
    change: modify
    signature: "export interface Moved { readonly id: number; readonly post: PostSummary; readonly back: Target; readonly at: string; readonly covered: readonly Covered[] }"
registry_entries:
  - file: tools/lint/feature-imports.json
    entry: web/views/calendar -> records/standing-approvals/covered.ts
    change: add
    reason: A drag finds the moved post's covered destinations before the move (PRD-005 Behaviour 7)
  - file: tools/lint/feature-imports.json
    entry: web/views/calendar -> records/standing-approvals/writes.ts
    change: add
    reason: The moved notice revokes the standing approval at once (PRD-005 Behaviour 7)
acceptance:
  - 'After a move (drag or keyboard) of a post whose summary (read before the move) has a scheduled destination with standingApprovalId "sa_1", the moved notice shows its existing text and Undo, plus "The API key can schedule this post again." and a button "Revoke standing approval"; a post with no covered scheduled destination shows the notice exactly as today, also when a blocked, canceled or published destination of it is bound to "sa_1".'
  - 'Clicking "Revoke standing approval" in the notice closes the notice and calls standingApprovalsRevoke with "sa_1" at once, with no confirm; success shows the toast "Standing approval revoked." and failure a destructive toast with apiErrorMessage.'
  - 'With two covered destinations on different standing approvals, the notice shows one button per standing approval, each labelled "Revoke standing approval for <channel displayName>"; clicking any of them closes the whole notice and revokes only that one, as Undo closes it today (the others stay revocable on the channels and API keys pages).'
  - 'After the move, the post summary in the calendar cache carries the standingApprovalId the reschedule response returned (null once the server voided the cover), so a second move of the same post shows no revoke button (the test''s own fake server returns the formerly covered destination still scheduled with standingApprovalId null, and serves the first range GET while holding later ones).'
  - 'The key calendar_moved_standing exists in the calendar catalog in en, sk and cs with "The API key can schedule this post again.", and `pnpm check` passes.'
if_unsure:
  - 'Compute covered as coveredBy(post.destinations.filter((d) => d.state === ''scheduled'')) on the post passed to send(), before the optimistic update: those are the destinations whose cover the server''s move ends, and a revoke always sends scheduled ones to draft, so their binding is live.'
  - Use useRevokeStanding from records/standing-approvals/writes.ts; its toasts are TASK-014's. Labels reuse the shell catalog's standing_revoke and standing_revoke_named.
  - Channel names come from the channels query the calendar already loads.
  - Undo keeps its current behaviour, also in the known case where the server sent every covered destination to draft and the notice still says "Moved".
  - 'Add readonly workspaceId: string to UndoNoticeProps, passed from body.tsx; read channelsQuery inside undo.tsx (the import is already declared). A channel missing from that list is named by providerUi(provider).name(), with the provider looked up by accountId in moved.post.destinations.'
  - The notice follows both a drag and a keyboard move (use-mover.ts), since both go through send().
  - The row becomes flex-wrap; the standing line is a second paragraph under the moved text; the controls go Undo, the revoke buttons, then Dismiss last.
  - Keep the channel-name lookup as a small local helper in undo.tsx.
  - No role check on the buttons (PRD-005 Permissions).
  - 'standing-move.test.tsx copies the private fakeServer of calendar.test.tsx and also answers /channels (with displayNames) and /standing-approvals/:id/revoke.'
  - Revoke buttons use buttonVariants with variant outline and size sm like Undo; put them in a small local component so UndoNotice stays within the function limits.
  - If a size budget fails, stop and report it; the budget file is protected. Commit only the paraglide-calendar output of the i18n script; if other generated output changes, stop and report.
  - Regenerate paraglide-calendar with the i18n script in packages/i18n/package.json; write sk and cs fresh.
out_of_scope:
  - Changes to the shared toast in packages/ui.
  - Any confirm dialog in the notice.
  - Any server change.
dependencies_allowed: false
---

# TASK-017: Offer the revoke in the calendar's moved notice

## Context

[PRD-005](../PRD-005-standing-approval-screens.md) Behaviour 7. A person's drag of a post scheduled under a standing approval ends its cover (ADR-0084): it goes to draft and the key can schedule it again. The calendar's existing moved notice (`undo.tsx`, shown for 8 seconds with Undo) is where the revoke is offered, because a drag has no dialog.

## Behaviour

- `Moved` carries the covered standing approvals of the post as it was before the move.
- The notice adds one line and one revoke button per standing approval; the button revokes at once.
- `merged()` copies `standingApprovalId` from the reschedule response, like the other destination fields.

## Notes

- The revoke needs no confirm here: a revoke is the brake and always safe (ADR-0084), and the notice closes by itself after 8 seconds.
