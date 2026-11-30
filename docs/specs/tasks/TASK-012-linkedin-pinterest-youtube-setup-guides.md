---
id: TASK-012
prd: PRD-004
title: Show the LinkedIn, Pinterest and YouTube setup guides
kind: logic
depends_on:
  - TASK-011
touches:
  - apps/web/src/lists/system/provider-apps/steps.ts
  - apps/web/src/lists/system/provider-apps/guide.test.tsx
  - apps/web/src/lists/system/provider-apps/steps.test.ts
  - apps/web/src/lists/system/provider-apps/linkedin-pinterest-youtube-guides.test.tsx
  - packages/i18n/messages/system/en.json
  - packages/i18n/messages/system/sk.json
  - packages/i18n/messages/system/cs.json
  - packages/i18n/src/paraglide-system/**
interface:
  - module: apps/web/src/lists/system/provider-apps/steps.ts
    change: modify
    signature: "export function guideSteps(provider: string, origin: string): readonly string[] | null (unchanged signature; now also returns steps for linkedin, pinterest and youtube)"
acceptance:
  - 'With a linkedin row the card shows a guide with exactly the five PRD-004 LinkedIn steps in English, in order, and no "Before you start" section; with a pinterest row, exactly the five Pinterest steps and the trial_access caveat message followed by "Checked <date>".'
  - 'With a youtube row the card shows a guide with exactly the six PRD-004 YouTube steps in English, in order, and the test_mode_token_expiry and app_review caveat messages in that order, each followed by "Checked <date>".'
  - Each of the three guides shows the route's callback URL with its copy button, its scopes and its command; the Instagram and X guides are unchanged (every guide.test.tsx assertion about them stays as it is).
  - 'The keys system_guide_linkedin_step_1 … _5, system_guide_pinterest_step_1 … _5 and system_guide_youtube_step_1 … _6 exist in the system en, sk and cs catalogs with the PRD-004 English strings; `pnpm check` passes and every size-limit entry passes.'
if_unsure:
  - Copy the English strings from the PRD-004 Steps table exactly, including quotation marks and trailing periods.
  - 'Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address); keep LinkedIn Page, Products, "Sign In with LinkedIn using OpenID Connect", "Share on LinkedIn", Auth, Client ID, Client Secret, Developer Terms, My apps, "Connect app", Manage, Configure, Standard, Upgrade, Google Cloud, YouTube Data API v3, Google Auth platform, Branding, Get Started, External, Create, Data Access, "Add or Remove Scopes", Clients, Create Client, Web application, Audience and Publish app in English; flag both catalogs for the owner''s eye-check in the PR.'
  - 'Tests go in the new file linkedin-pinterest-youtube-guides.test.tsx; build rows with providerApp from ./testing.ts plus per-test scopes and setupCaveats; follow guide.test.tsx for rendering and querying inside the guide section; add no new tests to guide.test.tsx and leave testing.ts unchanged.'
  - Add the three providers as entries to the steps map TASK-010 introduced.
  - 'guide.test.tsx: the only change is the row-and-guide test TASK-011 updated, which now also expects a YouTube guide (four "Set up the app" headings) right after the YouTube row; rename its title to match. testing.ts stays unchanged.'
  - 'steps.test.ts: the only change is removing "youtube" from the has-no-steps list.'
  - 'The new test file copies the small mount/card/guide helpers from guide.test.tsx locally (test files are outside jscpd); its card() waits for the "Network apps" region and then for the row of the provider it mounts (names from providerUi: "LinkedIn", "Pinterest", "YouTube"), not for Instagram.'
  - 'Test rows that carry caveats use checked "2026-11-30" and expect "Checked Nov 30, 2026".'
  - 'Check the catalog criterion in the new test file by reading packages/i18n/messages/system/{en,sk,cs}.json as copy.test.ts does (English exact, sk and cs non-empty, {origin} kept where the English has it); leave copy.test.ts unchanged. Test rows use the PRD-004 scope lists as string literals; never import @kronaut/providers in the web.'
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-system.
  - 'Run `pnpm --filter @kronaut/web build`, then `pnpm --filter @kronaut/web size`, after `pnpm check`; stop and report if any entry fails.'
out_of_scope:
  - Changing any file outside touches.
  - Guides for other providers.
  - Changing guide.tsx, card.tsx, the copy buttons, the route or any manifest.
  - Pinterest's availability.caveatKey message.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/system/en.json
    entry: system_guide_linkedin_step_1 … system_guide_linkedin_step_5, system_guide_pinterest_step_1 … system_guide_pinterest_step_5, system_guide_youtube_step_1 … system_guide_youtube_step_6
    change: add
    reason: LinkedIn, Pinterest and YouTube guide steps (PRD-004 UI); the same keys go into sk.json and cs.json
---

# TASK-012: Show the LinkedIn, Pinterest and YouTube setup guides

## Context

Part of [PRD-004](../PRD-004-network-app-guides-batch-2.md), section UI (Steps). After this task every network with a server app has a guide.

## Behaviour

- `guideSteps` returns the steps for `linkedin`, `pinterest` and `youtube`.
- LinkedIn's first step is the Page it asks for when the app is created (a step, not a caveat). Pinterest's Upgrade request is a step; its Trial facts are the `trial_access` caveat from TASK-009.

## Notes

- Facts: `docs/reference/provider-facts.md`, "Network app setup" (LinkedIn, YouTube) and the Pinterest bullets "App registration" (P9) and "Access tiers" (P2).
- Runs after TASK-010 and TASK-011 (shared `steps.ts` and catalogs).
