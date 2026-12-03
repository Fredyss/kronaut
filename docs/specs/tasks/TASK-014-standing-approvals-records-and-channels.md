---
id: TASK-014
prd: PRD-005
title: List and revoke live standing approvals on the channels page
kind: logic
depends_on: []
touches:
  - apps/web/src/records/standing-approvals/**
  - apps/web/src/pages/channels-page/channel-card.tsx
  - apps/web/src/pages/channels-page/standing.test.tsx
  - tools/lint/feature-imports.json
  - packages/i18n/messages/en.json
  - packages/i18n/messages/sk.json
  - packages/i18n/messages/cs.json
  - packages/i18n/src/paraglide/**
interface:
  - module: apps/web/src/records/standing-approvals/queries.ts
    change: add
    signature: "export type StandingApproval = StandingApprovalsListResponse['items'][number]; export function standingApprovalsKey(workspaceId: string): readonly ['standing-approvals', string]; export function standingApprovalsQuery(client: Client, workspaceId: string) (queryOptions with queryKey standingApprovalsKey(workspaceId), calling standingApprovalsList with query { live: 'true' } and returning data.items)"
  - module: apps/web/src/records/standing-approvals/writes.ts
    change: add
    signature: "export function useRevokeStanding(workspaceId: string) (useMutation whose variables are the standing approval id: string)"
  - module: apps/web/src/records/standing-approvals/revoke-button.tsx
    change: add
    signature: "export function RevokeStandingButton({ workspaceId, standingApprovalId, label, onRevoked }: { readonly workspaceId: string; readonly standingApprovalId: string; readonly label?: string | undefined; onRevoked?: (() => void) | undefined }): ReactNode (calls onRevoked after a successful revoke)"
  - module: apps/web/src/records/standing-approvals/channel-section.tsx
    change: add
    signature: "export function ChannelStandingApprovals({ workspaceId, channelId }: { readonly workspaceId: string; readonly channelId: string }): ReactNode (runs standingApprovalsQuery itself and renders that channel's rows, or nothing)"
  - module: apps/web/src/records/standing-approvals/standing-row.tsx
    change: add
    signature: "export function StandingApprovalRow({ workspaceId, approval, title }: { readonly workspaceId: string; readonly approval: StandingApproval; readonly title: string }): ReactNode"
registry_entries:
  - file: tools/lint/feature-imports.json
    entry: web/pages/channels-page -> records/standing-approvals/channel-section.tsx
    change: add
    reason: Each channel card lazy-loads its live standing approvals with Revoke (PRD-005 Behaviour 3)
acceptance:
  - 'On /channels, with standingApprovalsList returning one live item for channel A (windowEnd 2027-01-15, dailyCap 3, used 2) and none for channel B, channel A''s card shows "API key standing approval", "Until" with that date formatted by useFormat, "Daily cap 3" and "2 scheduled so far"; channel B''s card shows no standing approval section; the page calls standingApprovalsList once with live=true however many channels it shows.'
  - 'StandingApprovalRow shows a "Revoke" button to every viewer, whatever their role: ADR-0084 lets the granter and the key''s sponsor revoke whatever their role, and the list doesn''t say who they are, so the server judges; a 403 gives the failure toast of the next criterion.'
  - 'Clicking "Revoke" opens a confirm titled "Revoke this standing approval?" with "Keep" and "Revoke"; "Keep" closes it without a request; "Revoke" calls standingApprovalsRevoke with that id and an Idempotency-Key header, then shows the toast "Standing approval revoked.", and the standing approvals queries and every query under the [''posts'', workspaceId] prefix are refetched (onSettled); the confirm closes on settle and its Revoke button is disabled while pending.'
  - When the revoke request fails, a destructive toast shows apiErrorMessage of the error code (no toast for a 401, as records/groups/writes.ts does) and the row stays.
  - 'The keys standing_row_title, standing_row_until, standing_row_cap (plural), standing_row_used (plural), standing_revoke, standing_revoke_short, standing_revoke_named, standing_revoke_title, standing_revoke_body, standing_keep and standing_revoked exist in the shell catalog in en, sk and cs with the PRD-005 English strings, and `pnpm check` passes.'
if_unsure:
  - Follow records/groups/writes.ts for the mutation, toasts and error text, and lists/api-keys/key-row.tsx for the ConfirmDelete confirm.
  - 'standing_revoke_short is "Revoke": the row passes it as label, and the confirm''s confirm button uses it. RevokeStandingButton''s default label (no label given) is standing_revoke "Revoke standing approval". standing_revoke_named is "Revoke standing approval for {channel}", used by TASK-016 and TASK-017, not here.'
  - 'The posts refetch uses the literal prefix [''posts'', workspaceId], the value of postsKey in records/posts/queries.ts: one records feature may not value-import another (tier check), and the test pins that the posts query refetches.'
  - Every button this feature renders has type="button", as key-row.tsx does: RevokeStandingButton is also placed inside the composer's form (TASK-016).
  - Each revoke uses a fresh idempotency key (keyFor(null, id) from base/api/idempotency.ts).
  - 'The "Until <date>" line uses useFormat(null), as key-row.tsx does, and prints windowEnd as it comes.'
  - live=true also returns approvals whose window has ended; show them as the server returns them.
  - 'channel-card.tsx loads ChannelStandingApprovals with lazy() and Suspense fallback={null}, as it loads Followers and QueueEditor, so nothing new enters the shell bundle (/channels is eager and the shell budget is nearly full). Every card''s section uses the same query key, so TanStack sends one request. The section is a full-width block (basis-full) at the end of the card''s li; a row is a div.'
  - 'Put the toasts and the 401 skip in useRevokeStanding''s onSuccess and onError, as records/groups/writes.ts does, so TASK-017 gets them without the button; onRevoked runs through mutate(id, { onSuccess }) and the confirm closes in mutate''s onSettled.'
  - 'Message parameters: standing_row_until "Until {date}", standing_row_cap "Daily cap {count}", standing_row_used "{count} scheduled so far", standing_revoke_named "Revoke standing approval for {channel}"; plurals use the existing countPlural shape in en.json.'
  - 'Keep the row''s Revoke visible while the confirm is open, keep the server''s order (newest first), and give standingApprovalsQuery staleTime 30_000, so a card remount when brands load (ChannelList switches layout) sends no second request; a revoke invalidates it anyway.'
  - ChannelList already receives workspaceId; pass it through Cards to ChannelCard as its own prop, so channels-page.tsx stays unchanged.
  - 'RevokeStandingButton owns its Button, the ConfirmDelete and useRevokeStanding, calling mutate(id, { onSuccess: onRevoked, onSettled: close }); StandingApprovalRow uses it with the short label.'
  - queries.ts joins the shell data chunk through vite.config.ts; that is accepted, don't move it.
  - 'If a size budget in apps/web/.size-limit.js fails, stop and report it; the budget file is protected.'
  - 'The page test mounts the real app with createApp and App, as records/channels/channels.test.tsx does, mocks /v1/me, /channels, /channels/providers, brands, groups and /standing-approvals, and counts the GET requests to /standing-approvals.'
  - Render nothing while the list loads or when it fails.
  - Group items by channelId on the client; ignore items whose channel isn't on the page.
out_of_scope:
  - Granting from the channels page.
  - Showing the API key's name.
  - A role check on the Revoke button.
  - The composer, inbox and calendar (TASK-016, TASK-017).
dependencies_allowed: false
---

# TASK-014: List and revoke live standing approvals on the channels page

## Context

Part of [PRD-005](../PRD-005-standing-approval-screens.md), Behaviour 3 and 4. It adds the shared `records/standing-approvals` feature (queries, revoke, row) that TASK-015, TASK-016 and TASK-017 reuse, and the first screen that uses it.

## Behaviour

- One `standing_approvals.list?live=true` request per page.
- A row: title, "Until <date>", "Daily cap <n>", "<used> scheduled so far", and "Revoke" for every viewer (the server judges).
- Revoke: confirm, then the revoke call; success toast and refetch of the standing approvals and the posts; failure toast.

## Notes

- `records/standing-approvals` is a new tier-7 feature (docs/architecture/15-web-structure.md lists it).
- Shell catalog strings are budgeted (12/13 KB); keep them short.
- English copy from PRD-005: title "API key standing approval", confirm body "Every post still scheduled under it goes back to draft. The key can't schedule on this channel without an approval until someone grants a new one.", toast "Standing approval revoked.".
