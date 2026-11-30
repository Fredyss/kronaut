---
id: TASK-011
prd: PRD-004
title: Show the Discord, Discord bot and Bluesky setup guides
kind: logic
depends_on:
  - TASK-010
touches:
  - apps/web/src/lists/system/provider-apps/steps.ts
  - apps/web/src/lists/system/provider-apps/guide.tsx
  - apps/web/src/lists/system/provider-apps/guide.test.tsx
  - apps/web/src/lists/system/provider-apps/steps.test.ts
  - apps/web/src/lists/system/provider-apps/discord-bluesky-guides.test.tsx
  - packages/i18n/messages/system/en.json
  - packages/i18n/messages/system/sk.json
  - packages/i18n/messages/system/cs.json
  - packages/i18n/src/paraglide-system/**
interface:
  - module: apps/web/src/lists/system/provider-apps/steps.ts
    change: modify
    signature: "export function guideSteps(provider: string, origin: string): readonly string[] | null (unchanged signature; now also returns steps for discord, discord_bot and bluesky)"
  - module: apps/web/src/lists/system/provider-apps/steps.ts
    change: add
    signature: "export function guideShowsCallback(provider: string): boolean"
acceptance:
  - 'With a discord row the card shows a guide with exactly the three PRD-004 Discord steps in English, in order; with a discord_bot row, exactly the four Discord bot steps; each shows its own callback URL with its copy button, its scopes ("webhook.incoming", "guilds" for discord; "bot" for discord_bot) and its command, and no "Before you start" section.'
  - 'With a bluesky row the card shows a guide with exactly the one PRD-004 Bluesky step, the scopes "atproto" and "transition:generic", and the command with its copy button, and no callback URL label, code block or "Copy callback URL" button.'
  - guideShowsCallback returns false for "bluesky" and true for every other provider id, including instagram, x_com, discord and an unknown id; the Instagram and X guides are unchanged (every guide.test.tsx assertion about them stays as it is).
  - 'The keys system_guide_bluesky_step_1, system_guide_discord_step_1 … _3 and system_guide_discord_bot_step_1 … _4 exist in the system en, sk and cs catalogs with the PRD-004 English strings; `pnpm check` passes and every size-limit entry passes.'
if_unsure:
  - Copy the English strings from the PRD-004 Steps table exactly, including quotation marks and trailing periods.
  - 'Write sk and cs fresh following packages/i18n/messages/glossary.md (formal address); keep Discord Developer Portal, "Create App", Create, OAuth2, Redirects, Bot, "Reset Token", Client ID, Client Secret, KRONAUT_PUBLIC_URL, HTTPS and DISCORD_BOT_TOKEN in English; flag both catalogs for the owner''s eye-check in the PR.'
  - guide.tsx renders the callback block (label, code, copy button) only when guideShowsCallback(app.provider) is true; nothing else in guide.tsx changes.
  - The step functions take the origin argument only where a step uses {origin}; these steps don't. Add them as entries to the steps map TASK-010 introduced.
  - 'guide.test.tsx: the only change is the test "shows a guide only under the Instagram and X rows, right after each row", which now expects guides under Bluesky, Instagram and X (three "Set up the app" headings), Bluesky''s row followed by Bluesky''s guide, and still no YouTube guide; rename its title to match. testing.ts stays unchanged.'
  - 'steps.test.ts: the only change is removing "bluesky" from the has-no-steps list.'
  - 'The new test file copies the small mount/card/guide helpers from guide.test.tsx locally (test files are outside jscpd); its card() waits for the "Network apps" region and then for the row of the provider it mounts (names from providerUi: "Discord", "Discord (bot)", "Bluesky"), not for Instagram.'
  - 'The guideShowsCallback unit tests go in discord-bluesky-guides.test.tsx as their own describe block, not in steps.test.ts. Test rows keep providerApp''s default command and setupCaveats [] (these three providers have no caveats).'
  - 'Tests go in the new file discord-bluesky-guides.test.tsx; build rows with providerApp from ./testing.ts plus per-test scopes; follow guide.test.tsx for rendering and querying inside the guide section; add no new tests to guide.test.tsx and leave testing.ts unchanged.'
  - 'Check the catalog criterion in the new test file by reading packages/i18n/messages/system/{en,sk,cs}.json as copy.test.ts does (English exact, sk and cs non-empty, {origin} kept where the English has it); leave copy.test.ts unchanged. Test rows use the PRD-004 scope lists as string literals; never import @kronaut/providers in the web.'
  - Regenerate the compiled catalogs with `pnpm --filter @kronaut/i18n i18n`; never hand-edit packages/i18n/src/paraglide-system.
  - 'Run `pnpm --filter @kronaut/web build`, then `pnpm --filter @kronaut/web size`, after `pnpm check`; stop and report if any entry fails.'
out_of_scope:
  - Changing any file outside touches.
  - Guides for other providers.
  - Hiding scopes or the command for any provider, or changing the copy buttons, card.tsx, the route or any manifest.
  - Naming the Discord bot's code-grant toggle; its label is not confirmed.
dependencies_allowed: false
registry_entries:
  - file: packages/i18n/messages/system/en.json
    entry: system_guide_bluesky_step_1, system_guide_discord_step_1 … system_guide_discord_step_3, system_guide_discord_bot_step_1 … system_guide_discord_bot_step_4
    change: add
    reason: Bluesky, Discord and Discord bot guide steps (PRD-004 UI); the same keys go into sk.json and cs.json
---

# TASK-011: Show the Discord, Discord bot and Bluesky setup guides

## Context

Part of [PRD-004](../PRD-004-network-app-guides-batch-2.md), sections Behaviour (Bluesky, Discord) and UI (Steps). Discord and Discord bot are two guides for one Discord application with two callback URLs. Bluesky has no developer app and no redirect to register, so its guide drops the callback block.

## Behaviour

- `guideSteps` returns the steps for `discord`, `discord_bot` and `bluesky`.
- `guideShowsCallback('bluesky')` is false; the guide panel then omits the callback URL block. Every other guide keeps it.

## Notes

- Facts: `docs/reference/provider-facts.md`, "Network app setup" (Bluesky, Discord, Discord bot). Bluesky's client metadata must be served over HTTPS on the default port, which is why the step names `KRONAUT_PUBLIC_URL`.
- Runs after TASK-010 (shared `steps.ts` and catalogs).
