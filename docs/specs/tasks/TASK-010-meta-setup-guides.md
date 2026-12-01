---
id: TASK-010
prd: PRD-004
title: Show the Facebook and Threads setup guides
kind: logic
depends_on:
  - TASK-009
touches:
  - apps/web/src/lists/system/provider-apps/steps.ts
  - apps/web/src/lists/system/provider-apps/steps.test.ts
  - apps/web/src/lists/system/provider-apps/meta-guides.test.tsx
  - packages/i18n/messages/system/en.json
  - packages/i18n/messages/system/sk.json
  - packages/i18n/messages/system/cs.json
  - packages/i18n/src/paraglide-system/**
interface:
  - module: apps/web/src/lists/system/provider-apps/steps.ts
    change: modify
    signature: "export function guideSteps(provider: string, origin: string): readonly string[] | null (unchanged signature and results for every id; now also returns steps for facebook and threads; backed by a module-level ReadonlyMap<string, (origin: string) => readonly string[]> instead of the switch)"
acceptance:
  - 'With a facebook row (callbackUrl "https://kronaut.example.test/v1/oauth/facebook/callback") the card shows a guide whose ordered list holds exactly the six PRD-004 Facebook steps in English, in order, with step 4 reading "…to https://kronaut.example.test/v1/meta/facebook/deletion. …" and step 5 "…to https://kronaut.example.test/v1/meta/facebook/deauthorize."'
  - 'With a threads row the card shows a guide with exactly the six PRD-004 Threads steps in English, in order, with step 4 holding https://kronaut.example.test/v1/meta/threads/deauthorize and https://kronaut.example.test/v1/meta/threads/deletion.'
  - 'Each of the two guides shows the route''s callback URL, scopes and command, and its caveats with their messages: for facebook app_review and business_verification, for threads app_review, each followed by "Checked <date>"; the Instagram and X guides are unchanged (guide.test.tsx passes without edits) and guideSteps still returns null for any id without steps, including inherited keys such as "constructor".'
  - 'The keys system_guide_facebook_step_1 … _6 and system_guide_threads_step_1 … _6 exist in the system en, sk and cs catalogs with the PRD-004 English strings; facebook steps 4 and 5 and threads step 4 keep their {origin} parameter in every language; `pnpm check` passes and every size-limit entry passes.'
if_unsure:
  - Copy the English strings from the PRD-004 Steps table exactly, including quotation marks and trailing periods.
  - 'Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address); keep console and program names in English as Meta spells them ("Manage everything on your Page", Dashboard, Facebook Login for Business, Data Deletion Request URL, "Client OAuth Settings", "Deauthorize callback URL", "Data Deletion Requests URL", "Add or Remove Threads Test Users", Threads Tester, Threads app ID, Threads app secret); flag both catalogs for the owner''s eye-check in the PR.'
  - 'Replace the switch in steps.ts with a module-level ReadonlyMap from provider id to a small function (origin) => readonly string[], one function per provider, so later tasks only add entries and no function nears the 60-line limit; guideSteps returns the map entry''s result or null. Instagram and X results stay byte-identical.'
  - 'steps.test.ts: the only change is removing "facebook" and "threads" from the has-no-steps list; add a "constructor" entry to that list.'
  - Put the new catalog keys right after system_guide_x_com_step_3.
  - 'The new test file copies the small mount/card/guide helpers from guide.test.tsx locally (test files are outside jscpd); its card() waits for the "Network apps" region and then for the row of the provider it mounts (names from providerUi: "Facebook", "Threads"), not for Instagram.'
  - 'Test rows that carry caveats use checked "2026-11-30" and expect "Checked Nov 30, 2026".'
  - 'Tests go in the new file meta-guides.test.tsx; build rows with providerApp from ./testing.ts plus per-test scopes and setupCaveats; follow guide.test.tsx for rendering and querying inside the guide section; add no new tests to guide.test.tsx and leave testing.ts unchanged.'
  - 'Check the catalog criterion in the new test file by reading packages/i18n/messages/system/{en,sk,cs}.json as copy.test.ts does (English exact, sk and cs non-empty, {origin} kept where the English has it); leave copy.test.ts unchanged. Test rows use the PRD-004 scope lists as string literals; never import @kronaut/providers in the web.'
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-system.
  - 'Run `pnpm --filter @kronaut/web build`, then `pnpm --filter @kronaut/web size`, after `pnpm check`; stop and report if any entry fails.'
out_of_scope:
  - Changing any file outside touches.
  - Guides for other providers.
  - Changing guide.tsx, card.tsx, the copy buttons, the route or any manifest.
  - Any step about permissions Kronaut doesn't request (pages_read_user_content) or about config_id.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/system/en.json
    entry: system_guide_facebook_step_1 … system_guide_facebook_step_6, system_guide_threads_step_1 … system_guide_threads_step_6
    change: add
    reason: Facebook and Threads guide steps (PRD-004 UI); the same keys go into sk.json and cs.json
---

# TASK-010: Show the Facebook and Threads setup guides

## Context

Part of [PRD-004](../PRD-004-network-app-guides-batch-2.md), section UI (Steps). TASK-009 made the route return Facebook's and Threads' scopes and caveats; this task adds their steps, so the card shows their guides like Instagram's.

## Behaviour

- `guideSteps('facebook', origin)` and `guideSteps('threads', origin)` return the six steps each; the guide panel from PRD-003 renders them with no other change.
- Deauthorize and data deletion URLs are built from the callback URL's origin, like Instagram step 4 (ADR-0057 endpoints `/v1/meta/<provider>/deauthorize` and `/deletion`).

## Notes

- The step labels come from `docs/reference/provider-facts.md`, "Network app setup" (Facebook Page, Threads). Facebook step 5 names no menu on purpose: the docs don't confirm where the deauthorize field is.
- TASK-011 and TASK-012 also add to `steps.ts` and the catalogs, so they run after this task.
