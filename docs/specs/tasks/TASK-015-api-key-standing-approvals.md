---
id: TASK-015
prd: PRD-005
title: Grant and list standing approvals on each API key
kind: logic
depends_on:
  - TASK-014
touches:
  - apps/web/src/lists/api-keys/key-row.tsx
  - apps/web/src/lists/api-keys/settings-page.tsx
  - apps/web/src/lists/api-keys/standing/**
  - apps/web/src/records/auth/password-dialog.tsx
  - apps/web/src/records/auth/reauthenticate.ts
  - apps/web/src/views/approvals/actions.ts
  - apps/web/src/views/approvals/open-actions.tsx
  - apps/web/src/views/approvals/password-dialog.tsx
  - tools/lint/feature-imports.json
  - packages/i18n/messages/integrations/en.json
  - packages/i18n/messages/integrations/sk.json
  - packages/i18n/messages/integrations/cs.json
  - packages/i18n/src/paraglide-integrations/**
interface:
  - module: apps/web/src/records/auth/password-dialog.tsx
    change: add
    signature: "export function PasswordDialog({ pending, error, onConfirm, onClose }: PasswordDialogProps): ReactNode (moved unchanged from views/approvals/password-dialog.tsx, which is deleted)"
  - module: apps/web/src/records/auth/reauthenticate.ts
    change: add
    signature: "export function useReauthenticate() (moved unchanged from views/approvals/actions.ts, which now imports it)"
  - module: apps/web/src/lists/api-keys/standing/grant-form.ts
    change: add
    signature: "export type GrantProblem = 'channel' | 'date_past' | 'date_far' | 'cap'; export function grantProblem(input: { readonly channelId: string; readonly endDate: string; readonly dailyCap: string; readonly today: string }): GrantProblem | null; export function keyChannels(apiKey: ApiKey, channels: readonly Channel[]): Channel[]"
  - module: apps/web/src/lists/api-keys/standing/grant-dialog.tsx
    change: add
    signature: "export function GrantStandingDialog({ workspaceId, apiKey, onClose }: { readonly workspaceId: string; readonly apiKey: ApiKey; onClose(): void }): ReactNode"
  - module: apps/web/src/lists/api-keys/standing/key-standing.tsx
    change: add
    signature: "export function KeyStandingApprovals({ workspaceId, apiKey, approvals, channels }: { readonly workspaceId: string; readonly apiKey: ApiKey; readonly approvals: readonly StandingApproval[]; readonly channels: readonly Channel[] }): ReactNode"
registry_entries:
  - file: tools/lint/feature-imports.json
    entry: web/lists/api-keys -> records/standing-approvals/queries.ts
    change: add
    reason: The API keys page lists each key's live standing approvals (PRD-005 Behaviour 3)
  - file: tools/lint/feature-imports.json
    entry: web/lists/api-keys -> records/standing-approvals/standing-row.tsx
    change: add
    reason: Each key row shows its standing approvals with Revoke (PRD-005 Behaviour 3)
  - file: tools/lint/feature-imports.json
    entry: web/lists/api-keys -> records/auth/password-dialog.tsx
    change: add
    reason: A grant needs step-up, like an approval (ADR-0084, PRD-005 Behaviour 2)
  - file: tools/lint/feature-imports.json
    entry: web/lists/api-keys -> records/auth/reauthenticate.ts
    change: add
    reason: A grant needs step-up, like an approval (ADR-0084, PRD-005 Behaviour 2)
  - file: tools/lint/feature-imports.json
    entry: web/views/approvals -> records/auth/password-dialog.tsx
    change: add
    reason: The password dialog moved down to records/auth so tier 4 can use it
  - file: tools/lint/feature-imports.json
    entry: web/views/approvals -> records/auth/reauthenticate.ts
    change: add
    reason: The reauth hook moved down to records/auth so tier 4 can use it
acceptance:
  - 'grantProblem checks in this order and returns the first problem: "channel" for an empty channelId; "date_past" for an endDate that is empty, not a valid ISO date, or before today; "date_far" for an endDate after today + 89 days; "cap" for a dailyCap that, trimmed, is not 1 or 2 digits or is outside 1 to 20 (as rateLimitOf in draft.ts parses); otherwise null. keyChannels returns every channel for a key with resourceScope workspace or access null, and otherwise exactly the channels whose id is in access.accountIds or whose brandId is in access.brandIds.'
  - 'On /integrations/api-keys an active key row with the posts:schedule scope shows "Grant standing approval"; a revoked or expired key, or one without posts:schedule, does not. The dialog, titled "Grant standing approval", has Channel (an empty placeholder option "Choose a channel" selected by default, then keyChannels of the key), Ends (default today + 30 days) and Daily cap (default 3); on submit the first grantProblem shows under its field ("Pick a channel.", "Pick a date from today on.", "Pick a date within the next 90 days." or "Pick a whole number from 1 to 20.") with aria-invalid on that field and no request; submitting calls standingApprovalsGrant with { grantId, channelId, windowEnd, dailyCap }, where windowEnd is the start of the day after Ends in the browser time zone; on 201 the dialog closes, the toast "Standing approval granted." shows and the standing approvals query is refetched.'
  - 'When standingApprovalsGrant answers 403 with code forbidden and reauth_required in its details (errorCode and detailCodes from base/api/errors.ts), the password dialog opens; after authReauthenticate succeeds the grant is sent again with the same Idempotency-Key; a failed password shows the approval_reauth_failed text and keeps the dialog open.'
  - 'A 409 shows "This key already has a standing approval on this channel. Revoke it first.", a 422 whose details include policy_needs_more_approvals shows "This channel''s approval policy asks for more than one approval, so a standing approval can''t cover it.", any other failure shows apiErrorMessage of its code, each with role alert inside the dialog and the form values kept.'
  - 'Below each key, its live standing approvals (items whose grantId is the key id, from one standingApprovalsList request for the page) render as StandingApprovalRow titled with the channel''s displayName; the approval request flows in views/approvals still pass their existing tests; the new integrations keys exist in en, sk and cs, and `pnpm check` passes.'
if_unsure:
  - Follow lists/api-keys/create-dialog.tsx for the dialog layout and lists/api-keys/draft.ts (today, endOfDay) for dates; follow views/approvals/actions.ts useDecide for the step-up retry.
  - The submit button stays enabled; only the first problem shows, stored on submit and kept until the next submit.
  - 'The "Grant standing approval" button has no aria-label: its accessible name is its visible text, and tests find it with within(row).'
  - Each Channel option shows the channel's displayName, with the channel id as its value.
  - Every submit first resets the grant mutation, so a stale server error never shows next to a field problem.
  - The submit button is never disabled by form problems, only while the grant or the reauth is pending.
  - Put the new tests under lists/api-keys/standing/ (grant-form.test.ts, grant-dialog.test.tsx); they may mount the settings page the way settings-page.test.tsx does, which stays unchanged.
  - The Channel field copies TextField's structure (useId, Label htmlFor, aria-invalid only on a problem, aria-describedby to the error) around the ui Select, inside standing/.
  - GrantStandingDialog runs useQuery(channelsQuery(client, workspaceId)) itself (same key as the page, no extra request) and reads isPending for the loading option.
  - Cancel reuses integrations_api_keys_cancel; Daily cap copies the rate limit field (inputMode numeric, autoComplete off, no hint).
  - After a 201, invalidate standingApprovalsKey(workspaceId) in onSuccess, with the toast and onClose as useCreateApiKey in lists/api-keys/writes.ts does.
  - KeyStandingApprovals is a full-width (basis-full) block at the end of the key's li, after the buttons.
  - 'While channels load, the Channel select is disabled with one option, the shell key loading. Ends has min={today()} like the expiry field in create-dialog.tsx, and no max.'
  - 'Follow create-dialog.tsx while pending: fieldset disabled={pending}, no close while pending.'
  - The explanation line sits under the title as a muted paragraph; new keys are named integrations_standing_*.
  - Closing the password dialog without confirming resets the grant mutation, so no error line shows for reauth_required.
  - Accept any endDate Temporal.PlainDate.from accepts (the input is type=date); tests compute the expected windowEnd with the same Temporal expression rather than pinning a time zone.
  - 'Build windowEnd with the same logic as endOfDay in lists/api-keys/draft.ts (copied into grant-form.ts, same toString({ timeZoneName: ''never'' }) output).'
  - Use one idempotency key per request body, with keyFor and a fingerprint of the body, as useApprovalCall in views/approvals/actions.ts does; hide the dialog's error line while the password dialog is open.
  - Render PasswordDialog inside the grant dialog's Modal children, unchanged (its approval wording stays); Escape closing both is accepted.
  - The "Grant standing approval" button sits in key-row.tsx next to Revoke; KeyRow gains the props approvals and channels; KeyStandingApprovals filters by grantId itself, has no heading, renders nothing when empty, and skips an approval whose channel isn't in the list.
  - The channel select shows the shell key loading while channels load; a key that reaches no channel shows only the placeholder.
  - The PRD's DST edge (a fall-back change inside the window can make the server answer 422 too_long) shows the generic apiErrorMessage.
  - English copy is in PRD-005 Behaviour 2 and Edge cases; field labels "Channel", "Ends", "Daily cap"; buttons "Cancel" and "Grant".
  - The key row passes its approvals and the channels list down; settings-page.tsx runs the one list query and the channels query.
out_of_scope:
  - Changing an existing standing approval.
  - Any server change.
  - Granting from anywhere but the API keys page.
dependencies_allowed: false
---

# TASK-015: Grant and list standing approvals on each API key

## Context

[PRD-005](../PRD-005-standing-approval-screens.md) Behaviour 2 and 3. A person grants a standing approval for a key from Integrations → API keys and sees and revokes it there. The step-up dialog moves from `views/approvals` (tier 2) down to `records/auth` (tier 7), because `lists/api-keys` (tier 4) may not import a higher tier (docs/architecture/15-web-structure.md).

## Behaviour

- Grant dialog with Channel, Ends, Daily cap, the explanation line, and client-side limits before any request.
- Step-up on `reauth_required`, then the same request again.
- Error mapping for 409, 422 `policy_needs_more_approvals` and the rest.
- The key's live rows below it, with Revoke from TASK-014.

## Notes

- The move of `PasswordDialog` and `useReauthenticate` changes no behaviour of the approval screens.
- Server limits: window ends at most 90 days from now, cap 1–20 (`apps/server/src/actors/standing-approvals/store.ts`).
