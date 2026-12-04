---
id: TASK-016
prd: PRD-005
title: Say a post is under a standing approval in the composer and the inbox
kind: logic
depends_on:
  - TASK-013
  - TASK-014
touches:
  - apps/web/src/records/standing-approvals/covered.ts
  - apps/web/src/records/standing-approvals/covered.test.ts
  - apps/web/src/records/standing-approvals/notice.tsx
  - apps/web/src/records/standing-approvals/notice.test.tsx
  - apps/web/src/composer/compose/compose-bar.tsx
  - apps/web/src/composer/compose/compose-page.tsx
  - apps/web/src/composer/compose/standing.test.tsx
  - apps/web/src/lists/inbox/row.tsx
  - apps/web/src/lists/inbox/standing.test.tsx
  - tools/lint/feature-imports.json
  - packages/i18n/messages/en.json
  - packages/i18n/messages/sk.json
  - packages/i18n/messages/cs.json
  - packages/i18n/src/paraglide/**
interface:
  - module: apps/web/src/records/standing-approvals/covered.ts
    change: add
    signature: "export interface Covered { readonly standingApprovalId: string; readonly accountId: string } ; export function coveredBy(destinations: readonly { readonly standingApprovalId: string | null; readonly accountId: string }[]): Covered[]"
  - module: apps/web/src/records/standing-approvals/notice.tsx
    change: add
    signature: "export function StandingNotice({ workspaceId, covered, channelName, onRevoked }: { readonly workspaceId: string; readonly covered: readonly Covered[]; channelName(accountId: string): string; onRevoked?: (() => void) | undefined }): ReactNode"
registry_entries:
  - file: tools/lint/feature-imports.json
    entry: web/composer/compose -> records/standing-approvals/covered.ts
    change: add
    reason: The composer finds the opened post's covered destinations (PRD-005 Behaviour 5)
  - file: tools/lint/feature-imports.json
    entry: web/composer/compose -> records/standing-approvals/notice.tsx
    change: add
    reason: The composer says the post is under a standing approval and offers the revoke (PRD-005 Behaviour 5)
  - file: tools/lint/feature-imports.json
    entry: web/lists/inbox -> records/standing-approvals/covered.ts
    change: add
    reason: An inbox row finds whether its destination is covered (PRD-005 Behaviour 6)
  - file: tools/lint/feature-imports.json
    entry: web/lists/inbox -> records/standing-approvals/notice.tsx
    change: add
    reason: An inbox row says its destination is under a standing approval and offers the revoke (PRD-005 Behaviour 6)
acceptance:
  - 'coveredBy returns one entry per distinct standingApprovalId that is a string (null or a missing field is not covered), in the order of first appearance, with the accountId of that first destination; it returns [] when every standingApprovalId is null.'
  - 'StandingNotice keeps only the covered entries whose standingApprovalId is in the live list from standingApprovalsQuery (TASK-014) and renders nothing when none is left, also while the list loads or when it fails; for one entry it shows "Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again." and one RevokeStandingButton labelled "Revoke standing approval"; for two or more entries each button is labelled "Revoke standing approval for <channelName(accountId)>"; the text and the buttons show to every viewer (PRD-005 Permissions).'
  - 'Opening in the composer a post whose postsGet response has a destination with standingApprovalId "sa_1" shows the notice and its revoke button inside the compose bar''s When section, directly after the When fieldset and before the edit notes; after a successful revoke the composer reloads the opened post through its existing onReload when that is defined and the form has no unsaved edits; with unsaved edits it keeps them, and the next save continues on the post as the server now has it; a post whose destinations all have standingApprovalId null shows no notice; a new post shows no notice.'
  - 'An inbox row whose needs-action item has standingApprovalId "sa_1" shows the notice text and one "Revoke standing approval" button in the row, after RowActions; a row with null shows neither; revoking from the row calls standingApprovalsRevoke with "sa_1" after the TASK-014 confirm.'
  - 'The key standing_notice exists in the shell catalog in en, sk and cs with the PRD-005 English string (the button labels reuse TASK-014''s standing_revoke and standing_revoke_named), and `pnpm check` passes.'
if_unsure:
  - ComposeForm (compose-page.tsx) already holds workspaceId; add a workspaceId prop to ComposeBar and pass it from there. Name a channel by looking up the destination by accountId in opened.post.destinations and the channel in opened.channels (displayName), falling back to providerUi(provider).name(), as canceledLine in edit-notes.tsx does.
  - The notice reads the live list itself (records/standing-approvals/queries.ts is in the same feature), so the composer and inbox need no import of queries.ts.
  - In the inbox, channelName is the item's accountLabel; the inbox passes no onRevoked.
  - The notice runs the live list query only when covered is not empty, and counts entries after the live filter for the one-or-many label.
  - The composer test checks that clicking "Revoke standing approval" and confirming sends no schedule or post update request.
  - Regenerate the shell Paraglide output with pnpm --filter @kronaut/i18n i18n; write sk and cs fresh and as short as the English. If a size budget fails, stop and report it.
  - Reuse RevokeStandingButton and its confirm from TASK-014, passing onRevoked through; don't add a second revoke path.
out_of_scope:
  - The calendar drag (TASK-017).
  - Hiding or changing the composer's existing schedule, unschedule or cancel controls.
  - Any server change.
dependencies_allowed: false
---

# TASK-016: Say a post is under a standing approval in the composer and the inbox

## Context

[PRD-005](../PRD-005-standing-approval-screens.md) Behaviour 5 and 6. ADR-0084 requires that the screens where a person moves, unschedules or cancels a post scheduled under a standing approval say so and offer the revoke there. In the web app those are the composer (time change, keep as draft) and the inbox (cancel of a blocked or failed destination, ADR-0085).

## Behaviour

- `coveredBy` picks the distinct standing approvals of a post's or row's destinations.
- `StandingNotice` shows the text and one revoke button per standing approval.
- The composer shows it for an opened post; the inbox for a row.

## Notes

- `standingApprovalId` comes from TASK-013 in `PostsGetResponse` and `DestinationsNeedsActionResponse`.
- Shell catalog strings are budgeted: this task adds only `standing_notice`.
