---
id: TASK-008
prd: PRD-003
title: Show the Instagram and X setup guides with copy buttons
kind: logic
depends_on:
  - TASK-006
touches:
  - apps/web/src/lists/system/provider-apps/**
  - packages/i18n/messages/settings/en.json
  - packages/i18n/messages/settings/sk.json
  - packages/i18n/messages/settings/cs.json
  - packages/i18n/src/paraglide-settings/**
interface:
  - module: apps/web/src/lists/system/provider-apps/queries.ts
    change: add
    signature: "export type ProviderAppState = SystemProviderAppsResponse['providers'][number]; (card.tsx switches its row type to it)"
  - module: apps/web/src/lists/system/provider-apps/steps.ts
    change: add
    signature: "export function guideSteps(provider: string, origin: string): readonly string[] | null"
  - module: apps/web/src/lists/system/provider-apps/guide.tsx
    change: add
    signature: "export function ProviderGuide({ app }: { readonly app: ProviderAppState }): ReactNode"
  - module: apps/web/src/lists/system/provider-apps/copy-button.tsx
    change: add
    signature: "export function CopyButton({ text, label }: { readonly text: string; readonly label: string }): ReactNode"
acceptance:
  - 'In the Network apps card, the instagram and x_com rows each show a guide (a section labelled by its row, with the heading "Set up the app"; tests query inside it with within) with an ordered list of exactly the PRD-003 steps in English (Instagram 6, X 3); Instagram step 4 reads with {origin} = "https://kronaut.example.test" for the fixture callbackUrl "https://kronaut.example.test/v1/oauth/instagram/callback"; rows of other providers (fixture bluesky) show no guide; guideSteps returns null for any provider but instagram and x_com.'
  - 'Each guide shows "Permissions Kronaut asks for" with the route''s scopes as code items in order (omitted when scopes is null or []), "Before you start" with one message per setupCaveat followed by "Checked <date>" formatted by useDateFormat (the en login_availability, app_review, business_verification and paid_usage texts of PRD-003 for the fixture; the whole section is omitted when setupCaveats is []), the callbackUrl and the command exactly as the route returned them, and the hint "Run it in the folder with compose.yaml, …".'
  - 'Clicking "Copy callback URL" or "Copy command" calls navigator.clipboard.writeText once with exactly the shown callback URL or command and shows the toast "Copied." (role status); when writeText rejects or navigator.clipboard is undefined, the click shows "Couldn''t copy." (role alert) and throws nothing.'
  - Every caveat kind of the generated SDK type (ProviderAppState['setupCaveats'][number]['kind']) maps to exactly one message (system_guide_caveat_app_review, _business_verification, _paid_usage, _test_mode_token_expiry, _legal_entity, _login_availability), checked by the type system; the fixture's client-id placeholder (for example "<instagram app id>") appears only inside the command code element.
  - The keys system_guide_* listed in PRD-003 (steps, labels, caveats, copy) exist in the settings en, sk and cs catalogs with the PRD-003 English strings, Instagram step 4 keeps its {origin} parameter and system_guide_caveat_checked its {date} parameter in every language, and `pnpm check` passes.
if_unsure:
  - Copy the English strings from the PRD-003 UI table exactly, including quotation marks and the trailing periods.
  - Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address; "sieť" / "síť" for network); keep console menu names (Meta for Developers, "API setup with Instagram login", Instagram Tester, "Web App, Automated App or Bot", OAuth 2.0 Client ID) in English as the networks spell them; say in the PR that the owner should eye-check sk and cs.
  - Derive {origin} with new URL(app.callbackUrl).origin; never read window.location.
  - Follow CopyLink in apps/web/src/pages/post-page/copy-link.tsx for the clipboard and toast pattern, but do not import, move or change it; this copy button lives in lists/system/provider-apps.
  - Render the guide always expanded, below its row inside the card, as an ordered list for steps and lists for scopes and caveats; callback URL and command in code elements with a copy button each.
  - Export only what another file imports; fallow fails on unused exports.
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-settings.
  - Add ProviderAppState to queries.ts and switch card.tsx's row type to it, so the card and the guide share one row type.
  - Render each guide as a section labelled by its row (aria-labelledby the row title) with "Set up the app" as its heading.
  - Long code elements wrap (break-all); their text content stays exactly the route's string.
  - Omit the "Before you start" heading and list when setupCaveats is []; omit the scopes block when scopes is null or [].
  - 'Stop and report if `pnpm check` fails on jscpd or `pnpm dup` lists a pair of copy-button.tsx and copy-link.tsx, if a line in tools/lint/feature-imports.json seems needed, or if ANY size-limit entry fails (run `pnpm --filter @kronaut/web build` before `pnpm --filter @kronaut/web size`).'
  - 'Section ids: one id template `provider-app-${provider}` used in both files; card.tsx passes title={<span id={`provider-app-${app.provider}`}>{name}</span>} to StatusRow and guide.tsx labels its section with the same id; no interface or status-badge.tsx change.'
  - 'The guide is a sibling right after its StatusRow, spanning the card width; "Set up the app" is an h4, the other labels are plain text.'
  - 'Each caveat is one <li> holding the message and, as a muted line, "Checked <date>".'
  - 'For the callback URL and the command the order is label, then code block, then hint (command only), then copy button.'
  - 'The kind-to-message map is a Record<SetupCaveatKind, () => string> in guide.tsx, with a local unexported `type SetupCaveatKind = ProviderAppState[''setupCaveats''][number][''kind'']` there; the web app has no @kronaut/core dependency, so never import the core type.'
  - 'The shared fixture is apps/web/src/lists/system/provider-apps/testing.ts (TASK-006 creates it); extend it with instagram (four scopes, three caveats, the PRD command), x_com (the five X scopes of PRD-003 Data, paid_usage, the X command) and bluesky. Test the omission rules with per-test variants of the instagram entry (scopes null, scopes [], setupCaveats []).'
  - 'In sk and cs keep network program and credential names in English as the networks spell them (App Review, Business Verification, Client Secret, plus the console menu names); translate the generic words; flag both catalogs for the owner''s eye-check in the PR.'
  - 'Trust the route contract: no extra handling for malformed values (bad dates, unknown kinds, invalid URLs).'
out_of_scope:
  - Changing any file outside touches.
  - Steps, scopes or caveats for providers other than Instagram and X.
  - Any input field, form, secret entry or registration from the web.
  - A test-the-app button or any request other than the card's existing query.
  - Changing CopyLink, the post page or packages/ui.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/settings/en.json
    entry: system_guide_steps_title, system_guide_instagram_step_1 … system_guide_instagram_step_6, system_guide_x_com_step_1 … system_guide_x_com_step_3, system_guide_callback, system_guide_scopes, system_guide_caveats, system_guide_caveat_checked, system_guide_caveat_app_review, system_guide_caveat_business_verification, system_guide_caveat_paid_usage, system_guide_caveat_test_mode_token_expiry, system_guide_caveat_legal_entity, system_guide_caveat_login_availability, system_guide_command, system_guide_command_hint, system_guide_copy_callback, system_guide_copy_command, system_guide_copied, system_guide_copy_failed
    change: add
    reason: Copy of the setup guides (PRD-003 UI); the same keys go into sk.json and cs.json
---

# TASK-008: Show the Instagram and X setup guides with copy buttons

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), section UI (Guide panel). ADR-0073: per provider, the console steps, the callback URL built from `KRONAUT_PUBLIC_URL`, the scopes from the manifest, the caveats, and the exact register command, with copy buttons; every step and caveat message in en, sk and cs. This task adds the guides for Instagram and X inside the Network apps card from TASK-006, using the data the route from TASK-005 returns.

## Behaviour

- A guide renders for a row exactly when `guideSteps(provider, origin)` is not null: `instagram` and `x_com` in this batch.
- Content order: steps, callback URL with its copy button, scopes, caveats, command with its hint and copy button.
- Caveat text comes from one message per kind, then "Checked {date}" with the route's ISO date through `useDateFormat`.
- The guide shows only what the route returned; it never asks for or shows a secret. The client id is the `<… app id>` placeholder inside the command.

## Notes

- The steps' wording comes from `docs/architecture/11-operations.md` lines 40–45 (Instagram) and the X section of `docs/guides/self-hosting.md`; the PRD fixes the English.
- `toast` comes from `@kronaut/ui`, as in `copy-link.tsx`; its tests in `apps/web/src/pages/post-page/post-page.test.tsx` show how to stub `navigator.clipboard` and dismiss toasts between tests.
- `ProviderAppState` is added to and exported from `queries.ts` here, now that `guide.tsx` and `card.tsx` import it.
- Size budgets: the settings route chunk has 40 KB and, since PR #166 (merged before the build), the settings catalogs have 11 KB. Run `pnpm --filter @kronaut/web build`, then `pnpm --filter @kronaut/web size`, after `pnpm check`.
