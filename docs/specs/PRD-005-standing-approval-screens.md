# PRD-005: Standing approval screens

Status: done (merged in #222)
Owner: Frederik Schlentc
Date: 2026-12-03

## Goal

A person can grant, see and revoke a standing approval for an API key from the web app, and every screen where a person moves, unschedules or cancels a post scheduled under one says so and offers the revoke there ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md), [ADR-0085](../adr/0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md)). The server, schema and SDK shipped in #206 and #207; this PRD adds one read field and the screens. It finishes Outcome 3 of the [Goal](../GOAL.md).

## Scope

**In:**

- The post read (`GET /posts/:id`, `GET /posts`) and the inbox read (`GET /needs-action`) show each destination's standing approval id, or null.
- Integrations → API keys: each key lists its live standing approvals and offers "Grant standing approval" and "Revoke".
- Channels page: each channel lists its live standing approvals with "Revoke".
- The composer (an opened post), the inbox row and the calendar's moved notice say a post is scheduled under a standing approval and offer the revoke.
- The step-up password dialog moves to `records/auth` so the API keys page can use it.

**Out (non-goals):**

- Changing or extending a standing approval (ADR-0084: revoke and grant anew).
- A grant from the channels page.
- Showing the key's name outside the API keys page (non-admins can't read keys).
- Any server rule change, any migration, any new route.
- Notifications UI: the server already sends them.

## Behaviour

### Normal path

1. **Read field.** Every destination in a post read carries `standingApprovalId`: the public id of the standing approval it is bound to, or `null`. A destination back in `draft` has `null`; a `blocked` or `canceled` one that kept its binding (ADR-0085) still shows it.
2. **Grant.** On the API keys page, an active key row with the `posts:schedule` scope has "Grant standing approval". The dialog asks for:
   - **Channel:** the channels the key reaches (a key with `resourceScope: workspace` or `access: null`: every channel the viewer sees; otherwise the channels in `access.accountIds` plus the channels whose `brandId` is in `access.brandIds`).
   - **Ends:** a date in the viewer's time zone, from today to today + 89 days, default today + 30 days; sent as the start of the next day, as the API key expiry does (`lists/api-keys/draft.ts`), so the window never passes the server's 90-day limit.
   - **Daily cap:** an integer 1–20, default 3.
   - A line of copy: "Posts this key writes for this channel, scheduled before the end date, go out without an approval of each one, up to the daily cap. Revoke it to stop them."
   On submit it calls `standing_approvals.grant`. When the server answers `reauth_required`, the step-up password dialog opens; after a correct password the grant is sent again with the same idempotency key. On success the dialog closes, a toast says "Standing approval granted." and the key's list shows the new row.
3. **Lists.** A live standing approval row shows the channel name (API keys page) or "API key standing approval" (channels page), "Until <date>", "Daily cap <n>" and "<used> scheduled so far", plus "Revoke" for every viewer (see Permissions). Rows come from one `standing_approvals.list?live=true` query per page, grouped on the client.
4. **Revoke.** "Revoke" opens a confirm: title "Revoke this standing approval?", body "Every post still scheduled under it goes back to draft. The key can't schedule on this channel without an approval until someone grants a new one.", buttons "Keep" and "Revoke". On success: toast "Standing approval revoked.", the standing list, the posts, the calendar and the inbox refetch (a revoke can block a partly published destination, ADR-0085).
5. **Composer.** When the opened post has a destination with a `standingApprovalId`, and that standing approval is still live, the composer shows a notice after the When fieldset: "Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again." with one "Revoke standing approval" button per distinct id (labelled "Revoke standing approval for <channel>" when there are two or more). Everyone sees the text and the buttons (see Permissions). After a revoke the composer reloads the post, unless the form has unsaved edits: then it keeps them, and the next save continues on the post as the server now has it.
6. **Inbox.** A row whose destination has the `standingApprovalId` of a live standing approval shows the same notice text and one "Revoke standing approval" button, next to its existing actions.
7. **Calendar drag.** After a move (drag or keyboard) of a post which had a scheduled destination with a `standingApprovalId` (read before the move; a move ends the cover only of scheduled destinations), the calendar's existing moved notice (with Undo) adds "The API key can schedule this post again." and a button "Revoke standing approval" (one per distinct id, naming the channel when there are two or more). Any revoke button closes the notice and revokes at once, without a confirm, and toasts "Standing approval revoked.".

### Edge cases

| Case | Expected result |
| --- | --- |
| Empty: no live standing approval | No list section on the key row or channel card; no notice anywhere, also for a blocked or canceled destination that kept the binding of a revoked one |
| Duplicate: key already has a live one on the channel | Grant fails with 409; the dialog shows "This key already has a standing approval on this channel. Revoke it first." |
| Too large: end date past today + 89 days, or a cap that is not a whole number from 1 to 20 | The form refuses before sending: "Pick a date within the next 90 days." / "Pick a whole number from 1 to 20." |
| End date empty or before today | Refused before sending: "Pick a date from today on." |
| No channel chosen (the dialog opens on "Choose a channel") | Refused before sending: "Pick a channel." |
| Concurrent: revoked elsewhere | Revoking a revoked one succeeds (204, server); the list refetch drops it |
| Unauthorised grant (403, or no right to approve) | Dialog shows the server's message through `apiErrorMessage` |
| Policy asks for more than one approval (422 `policy_needs_more_approvals`) | "This channel's approval policy asks for more than one approval, so a standing approval can't cover it." |
| Revoked, expired key | No "Grant standing approval" on that row; its live rows still show with Revoke |

### Errors

| Failure | What the user sees | What the system does |
| --- | --- | --- |
| Grant request fails otherwise | `apiErrorMessage` text in the dialog, role alert | Keeps the form values and the idempotency key for a retry |
| Wrong step-up password | The existing `approval_reauth_failed` text | Dialog stays open |
| Revoke fails | Destructive toast with `apiErrorMessage` | Nothing changes |
| Standing list fails to load | Key rows and channel cards render without the section | No retry loop beyond the query client's default |

## Data

- No schema change. `post_destinations.standing_approval_id` exists (migration 0047).
- Read DTO: `PostDestinationSchema` and the summary's destination pick gain `standingApprovalId: string | null` (public id kind `standingApproval`).

## Interfaces

- `GET /v1/workspaces/:id/posts/:postId`, `GET /v1/workspaces/:id/posts` and `GET /v1/workspaces/:id/needs-action`: each destination or item gains `standingApprovalId`. Additive; `pnpm gen:api` output committed.
- Web modules: see the tasks' `interface` fields.

## UI

- Strings in en, sk and cs. Grant dialog and API key rows: the `integrations` catalog. Strings shown on several routes (notice, revoke confirm, revoke toasts, list row): the shell catalog (`messages/{en,sk,cs}.json`), kept short because of the 12/13 KB budget. The moved-notice line: the `calendar` catalog.
- Counts use plural variants ("<n> scheduled so far", "Daily cap <n>").
- Dates through `useFormat`, never by hand.
- Loading: list sections render nothing until loaded; the grant dialog's channel select shows "Loading…" while channels load.

## Permissions and security

- Grant: the server decides (`approvals:decide`, step-up, sponsor rule). The web shows the button on active keys only; the API keys page is already limited to who may manage keys.
- Revoke: the button shows to every viewer, on every screen. ADR-0084 lets the granter and the key's sponsor revoke whatever their role, and the web can't tell who the sponsor is, so the server judges (403 → destructive toast).
- No API key path: all three routes are session only.
- `standingApprovalId` is shown to every reader of the post, API keys included: the id alone grants nothing, and a key may learn its post is covered.

## Limits

- Window at most 90 days, cap 1–20 (server limits, mirrored in the form).
- One list request per page, not one per row.
- Bundle budgets in `apps/web/.size-limit.js` must hold.

## Rollout

- No flag. The read field ships first (TASK-013); the screens follow. Each task leaves `main` green.

## Testing

- DB test: a destination scheduled by a key under a standing approval reads with its id; a normal one with null; after a person's reschedule, null.
- Web component tests with mocked SDK calls: grant success, step-up then success, 409 and 422 messages, form limits, revoke confirm, notice visibility and the moved notice's revoke.

## Technology

None.

## Defaults for the unforeseen

- Follow the reference feature (Saved texts) and the nearest existing screen: `lists/api-keys/key-row.tsx` and `create-dialog.tsx` for the dialog, `views/approvals/actions.ts` for step-up, `records/groups/writes.ts` for toasts.
- Prefer the stricter check in the form; the server stays the source of truth.
- Prefer fewer strings in the shell catalog.

## Decisions

| Decision | Reason |
| --- | --- |
| Grant only from the API key row; channels page lists and revokes | Owner's choice 2026-12-03; one grant place, the brake wherever a revoker meets it (ADR-0084) |
| Notice + revoke button in the composer and inbox; after a drag, the button sits in the calendar's existing moved notice | Owner's choice 2026-12-03 (toast action); the moved notice is that toast already, so the shared toast in packages/ui stays as it is |
| The moved notice's revoke has no confirm | Revoke is the brake and always safe (ADR-0084); the notice closes after 8 seconds, so a confirm would vanish with it |
| Default window 30 days, default cap 3 | Server default cap is 3; 30 days is a third of the maximum, so a forgotten one ends |
| End date picked as a day, sent as the start of the next day in the viewer's zone, latest today + 89, and never past 90 × 24 h from now (a DST fall-back makes the last day an hour longer) | People think in days; matches the key expiry field; stays inside the server's 90 days from now |
| No key name outside the API keys page | Key list is limited to who manages keys (ADR-0070) |
| `standingApprovalId` visible to API keys too | The id grants nothing; agents benefit from knowing the cover |
| Revoke button shown to every viewer | ADR-0084: the brake must reach the granter and the sponsor whatever their role; the list doesn't name the sponsor, so only the server can judge |
| Password dialog and reauth hook move to `records/auth` | `lists/api-keys` (tier 4) may not import `views/approvals` (tier 2) |
| New records feature `records/standing-approvals` | Queries, revoke and the notice are used by tiers 1, 2, 4 and 5 |

## Open questions

