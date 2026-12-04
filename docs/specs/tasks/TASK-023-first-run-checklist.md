---
id: TASK-023
prd: PRD-007
title: Show a first-run checklist on the home page
kind: logic
depends_on: [TASK-021]
touches:
  - apps/web/src/records/onboarding/**
  - apps/web/src/views/calendar/calendar-page.tsx
  - apps/web/src/views/calendar/onboarding.test.tsx
  - apps/web/src/views/calendar/calendar.test.tsx
  - apps/web/src/views/calendar/grid.test.tsx
  - apps/web/src/records/auth/login-page.test.tsx
  - tools/lint/feature-imports.json
  - packages/i18n/messages/calendar/en.json
  - packages/i18n/messages/calendar/sk.json
  - packages/i18n/messages/calendar/cs.json
  - packages/i18n/src/paraglide-calendar/**
interface:
  - module: apps/web/src/records/onboarding/steps.ts
    change: add
    signature: "export const ONBOARDING_STEPS = ['channel', 'apiKey', 'agentDraft', 'agentApproved', 'agentPublished'] as const; export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]; export interface ChecklistStep { readonly id: OnboardingStep; readonly done: boolean; readonly current: boolean } ; export interface Checklist { readonly steps: readonly ChecklistStep[]; readonly doneCount: number; readonly allDone: boolean } ; export function checklistSteps(progress: Readonly<Record<OnboardingStep, boolean>>): Checklist"
  - module: apps/web/src/records/onboarding/hidden.ts
    change: add
    signature: "export function hiddenKey(workspaceId: string, userId: string): string (returns 'kronaut:onboarding-hidden:<workspaceId>:<userId>'); export function isHidden(workspaceId: string, userId: string): boolean; export function hide(workspaceId: string, userId: string): void (both ignore a storage that throws)"
  - module: apps/web/src/records/onboarding/queries.ts
    change: add
    signature: "export function onboardingKey(workspaceId: string): readonly ['onboarding', string]; export function onboardingQuery(client: Client, workspaceId: string) (queryOptions calling onboardingGet with path { workspaceId } and returning data)"
  - module: apps/web/src/records/onboarding/checklist.tsx
    change: add
    signature: "export function OnboardingChecklist({ workspaceId, userId, role }: { readonly workspaceId: string; readonly userId: string; readonly role: string }): ReactNode"
registry_entries:
  - file: tools/lint/feature-imports.json
    entry: web/views/calendar -> records/onboarding/checklist.tsx
    change: add
    reason: The home page (the calendar) shows the first-run checklist above its toolbar (PRD-007 Behaviour, First-run checklist)
  - file: tools/lint/feature-imports.json
    entry: web/records/onboarding -> i18n/calendar.ts
    change: add
    reason: The checklist renders only on the home route, whose strings live in the calendar catalog
acceptance:
  - 'checklistSteps returns the five steps in ONBOARDING_STEPS order with done copied from progress, current true only on the first step that is not done, doneCount the number of done steps and allDone true only when all five are done (then no step is current); for { channel: true, apiKey: false, agentDraft: true, agentApproved: false, agentPublished: false } it gives doneCount 2 and current on apiKey.'
  - 'On / an owner (and an admin) whose onboarding answer has channel true and the rest false sees a region titled "Get your agent posting" with "1 of 5 done" and the five step labels in order; "Connect a channel" is marked done (visible check, "Done" for screen readers), "Create an API key" is the current step (aria-current="step") and links to /settings/api-keys; "Connect a channel" links to /channels, "Let your agent write a draft" to /settings/api-keys, "Approve your agent''s post" to /inbox, and "See it published" has no link.'
  - 'An editor, contributor, viewer or client sees no checklist and the page sends no request to /onboarding; with every flag true, or while the request is pending, or when it fails, no checklist renders.'
  - 'Pressing "Hide" removes the checklist at once and stores "1" under kronaut:onboarding-hidden:<workspaceId>:<userId>; with that value present on load, no checklist renders and no request to /onboarding is sent; a localStorage that throws still lets Hide remove the checklist for the session.'
  - 'Every new key exists in the calendar catalog in en, sk and cs with the PRD-007 English copy, the count uses plural variants, and `pnpm check` passes.'
if_unsure:
  - "calendar-page.tsx renders <OnboardingChecklist workspaceId={workspace.id} userId={me.user.id} role={workspace.role} /> as the first child of the main section, before CalendarToolbar, only when workspace and me are loaded; read me from the meQuery it already runs."
  - The checklist decides on isManager(role) from base/api/me.ts and on isHidden before it enables the query (enabled false otherwise), so no request goes out for non-managers or hidden checklists.
  - Hide sets component state and calls hide(); the state makes the checklist vanish even when storage throws.
  - "Message keys in the calendar catalog: onboarding_title (\"Get your agent posting\"), onboarding_count (\"{done} of 5 done\", plural on done, using the existing plural shape of the catalog), onboarding_channel, onboarding_api_key, onboarding_agent_draft, onboarding_agent_approved, onboarding_agent_published, onboarding_done (\"Done\"), onboarding_hide (\"Hide\"). Write sk and cs fresh."
  - "Links use TanStack Router's Link; the steps are an ol; the region is a section with aria-labelledby pointing at the title."
  - "One step is an li holding: the check icon (aria-hidden) and an sr-only \"Done\" when done, then the label, as a Link when the step has one. aria-current=\"step\" goes on the li. So each link's accessible name is exactly its label; tests query within(listitem) per step."
  - "isHidden returns false when storage throws, as storedCollapsed in views/calendar/sidebar.tsx does."
  - "onboarding_count takes the input done, with local donePlural = done: plural, following the catalog's existing plural shape."
  - "The failure case in tests mocks /onboarding with a 403 (a 5xx is retried twice by app.tsx's retry)."
  - Follow apps/web/src/views/calendar/sidebar.tsx for guarded localStorage reads and writes.
  - onboarding.test.tsx mounts the real app with createApp and App, as views/calendar/calendar.test.tsx does, mocks /v1/me (role per case) and /onboarding, and counts the requests to /onboarding; checklistSteps gets its own small unit test in apps/web/src/records/onboarding/steps.test.ts.
  - Use the SDK function onboardingGet that TASK-021 generates; don't call fetch directly.
  - "Existing app tests that land on / as an owner (records/auth/login-page.test.tsx, views/calendar/calendar.test.tsx, views/calendar/grid.test.tsx) get one more mocked path, /v1/workspaces/ws_1/onboarding, answering all five flags true, so they render no checklist and keep their assertions; login-page.test.tsx otherwise answers an unknown path with 401, which would send it to /login."
  - "A flag missing from the answer counts as not done."
  - "isHidden is true only for the stored value \"1\"."
  - "Use hiddenKey in onboarding.test.tsx and ONBOARDING_STEPS in steps.test.ts; drop an export only if pnpm fallow still flags it."
  - "Draw the check with Icon from apps/web/src/base/ui/icon.tsx inside records/onboarding (views/calendar/icons.tsx is a higher tier)."
  - "Hide is Button variant ghost, size sm; the title is an h2 whose id aria-labelledby names; the section uses Card's base classes from packages/ui/src/card.tsx (rounded-xl border bg-card text-card-foreground shadow-sm) with tighter padding; onboardingQuery sets no staleTime."
  - "onboarding.test.tsx calls localStorage.clear() in afterEach. The throwing-storage case spies on Storage.prototype getItem and setItem to throw, restored in afterEach."
  - "Before an absence assertion, wait for the calendar toolbar (it renders once me loads); for the 403 case, first wait until the /onboarding request was counted."
  - "If a size budget in apps/web/.size-limit.js fails, stop and report it; the budget file is protected."
out_of_scope:
  - Storing the hidden flag on the server, or any other route than onboarding.get.
  - A loading spinner, an error message or a retry button for the checklist.
  - Changing the calendar toolbar, body, sidebar or any other calendar source file than calendar-page.tsx; in calendar.test.tsx, grid.test.tsx and login-page.test.tsx change nothing but the /onboarding mock.
  - Showing the checklist anywhere but the home page.
dependencies_allowed: false
---

# TASK-023: Show a first-run checklist on the home page

## Context

Part of [PRD-007](../PRD-007-agent-onboarding.md), Behaviour "First-run checklist" and UI. It reads TASK-021's route and shows owners and admins what is left before their first agent post is published.

## Behaviour

- Owners and admins, not hidden in this browser, at least one step open: the checklist with title, count, five steps and Hide.
- Steps in order: channel, API key, agent draft, approval, published; done steps checked, the first open one current.
- Nothing renders while loading, on error, when all is done, or for other roles.

## Notes

- `records/onboarding` is a new tier-7 web feature (docs/architecture/15-web-structure.md lists it once PR #214 merges). It imports only base folders, `@kronaut/*` and the calendar catalog.
- The home route is `/`, and its page is views/calendar/calendar-page.tsx.
