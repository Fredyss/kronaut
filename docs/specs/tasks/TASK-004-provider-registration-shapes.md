---
id: TASK-004
prd: PRD-003
title: Declare each provider's registration shape and drive the CLI from it
kind: logic
depends_on: []
touches:
  - apps/server/src/base/providers/registration.ts
  - apps/server/src/base/providers/registration.test.ts
  - apps/server/src/actors/cli/provider-apps-command.ts
  - apps/server/src/actors/cli/usage.test.ts
  - apps/server/src/cli.ts
interface:
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export type StdinSecret = 'app_secret' | 'client_secret' | 'bot_token';"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export interface StdinLine { readonly secret: StdinSecret; readonly env: string }"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export type StdinShape = readonly [] | readonly [StdinLine & { readonly secret: 'app_secret' }] | readonly [StdinLine & { readonly secret: 'client_secret' }] | readonly [StdinLine & { readonly secret: 'client_secret' }, StdinLine & { readonly secret: 'bot_token' }];"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export interface RegistrationShape { readonly clientIdLabel: string | null; readonly stdin: StdinShape }"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export function registrationShape(provider: string): RegistrationShape | undefined"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export function registrableProviders(): readonly string[]"
  - module: apps/server/src/base/providers/registration.ts
    change: add
    signature: "export function registerCommandLine(provider: string): string | null"
acceptance:
  - 'registrableProviders() returns exactly ["bluesky", "discord", "discord_bot", "facebook", "instagram", "linkedin", "pinterest", "threads", "x_com", "youtube"]; registrationShape returns the label and stdin lines of the PRD-003 shape table for each (bluesky {clientIdLabel: null, stdin: []}; discord_bot "discord client id" with client_secret DISCORD_CLIENT_SECRET then bot_token DISCORD_BOT_TOKEN; pinterest client_secret PINTEREST_APP_SECRET; …) and undefined for "mastodon" and "nope".'
  - 'registerCommandLine returns exactly `printf ''%s'' "$INSTAGRAM_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register instagram --client-id <instagram app id>` for instagram, `printf ''%s'' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register x_com --client-id <x oauth 2.0 client id>` for x_com, `printf ''%s\n%s\n'' "$DISCORD_CLIENT_SECRET" "$DISCORD_BOT_TOKEN" | docker compose run --rm -T cli kronaut provider-app register discord_bot --client-id <discord client id>` for discord_bot, `docker compose run --rm cli kronaut provider-app register bluesky` for bluesky, and null for mastodon.'
  - In usage.test.ts, the existing regex test is replaced by two literal fixtures captured from the default branch before this change, en (LANG=C) and sk (LANG=sk_SK.UTF-8), and the stderr of `node apps/server/src/cli.ts nope` equals each byte for byte (exit code 2 both times), and cli.ts and provider-apps-command.ts no longer contain a per-provider usage line or the literal "discord_bot".
  - 'Error output and exit codes stay byte-identical, each pinned by a test that needs no database: bluesky with --client-id 1 → "bluesky takes no --client-id"; x_com without --client-id, and with --client-id "bad id", → "--client-id <x_com app id> is required"; instagram with a valid id and empty stdin → "the app secret on stdin is empty"; x_com with a two-line secret → "the app secret on stdin must be one line"; discord_bot with one stdin line → "pipe the client secret and the bot token on stdin, one per line"; mastodon → the provider_unsupported message; each followed by the usage text where today''s CLI prints it.'
  - The existing apps/server/src/actors/cli/provider-apps.db.test.ts and cli.db.test.ts pass without edits, and `pnpm check` passes.
if_unsure:
  - This is a behaviour-preserving refactor (docs/architecture/13-code-structure.md, Refactors). Capture today's output before changing code; any visible difference is a failure.
  - Keep today's quirk that the missing-or-invalid client id message is built as `--client-id <${provider} app id>` from the provider id, not from clientIdLabel.
  - The usage note per shape is today's message mapping - [] → no note, [app_secret] → usage_app_secret_stdin, [client_secret] → usage_client_secret_stdin, [client_secret, bot_token] → usage_bot_token_stdin; the note keeps its parentheses as in today's cli.ts. The usage builder and the stdin parser switch on the StdinShape tuple and end with a `never` check, so a new shape fails to compile.
  - Padding - each stdin note starts at column max(75, line length + 1), that is `line.padEnd(74) + ' '`, with 74 as a named constant; the register lines keep today's order (registrableProviders()).
  - The usage-line builder is a private (non-exported) helper in cli.ts.
  - Look providers up with Object.hasOwn or a Map, never a plain `in` or index on an object literal; registration.test.ts asserts registrationShape('constructor') === undefined and registerCommandLine('constructor') === null.
  - The stdin parser checks follow the shape's line count - one line → today's single-secret checks and messages, two lines → today's discord_bot checks and messages; Bluesky (no client id, no stdin) keeps registerBluesky and its KRONAUT_PUBLIC_URL read.
  - Client id formats stay in base/providers/client-ids.ts; registration.ts may import it but does not duplicate the patterns. (Superseded after delivery by #173: the patterns moved onto the registration declaration and client-ids.ts was removed, so the provider list exists once.)
  - registration.ts sits in the base folder providers and value-imports only packages and its own folder; no line in tools/lint/feature-imports.json.
  - Tests spawn the CLI with process.execPath as usage.test.ts already does, with an env that holds no database URL, so no path reaches the database.
  - 'Dispatch on the shape, not on provider names: a shape without a label rejects --client-id with bluesky_client_id, and an empty stdin shape registers through registerBluesky.'
  - 'Check order in the register command: no shape → provider_unsupported; shape label null and --client-id given → bluesky_client_id; then the isSecretAppProvider guard → provider_unsupported; then a missing or invalid client id → option_required; then stdin. Add an error test for "nope --client-id 1" (provider_unsupported).'
  - 'usage.test.ts has one local helper runCli(args, { lang, stdin? }) that spawns process.execPath with cli.ts, writes stdin when given and always ends stdin, with env holding only PATH and LANG; every CLI test uses it.'
  - 'Error tests run under LANG=C and assert stderr === `${message}\n${EN_USAGE}` and exit code 2, where EN_USAGE is the en usage fixture.'
  - 'Run `pnpm fallow`; if it flags registerCommandLine or an exported type as unused before TASK-005 imports it, report that in the PR; do not remove or hide the export.'
  - 'EN_USAGE and SK_USAGE are usage(m) plus "\n", from "usage:" through the last line; the nope tests assert `unknown command\n${EN_USAGE}` and the sk equivalent.'
  - 'The stdin parser is called only for non-empty shapes; its case 0 throws a plain unreachable Error. No handling for unused label and stdin combinations.'
  - 'registration.test.ts types its expected table with RegistrationShape and StdinLine.'
out_of_scope:
  - Changing any file outside touches.
  - Changing any CLI message in packages/i18n/messages/cli or its compiled output.
  - Fixing the client id message quirk or the usage padding.
  - Changing provider-apps.ts (the database writes) or client-ids.ts.
  - Changing docs/guides/self-hosting.md or 11-operations.md.
  - Exposing the shapes through a route (TASK-005).
dependencies_allowed: false
---

# TASK-004: Declare each provider's registration shape and drive the CLI from it

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), sections Normal path (Command shapes, Command text, CLI) and Interfaces. ADR-0073 asks for one declaration per provider - whether it takes `--client-id` and which stdin lines it reads, in order - read by `kronaut provider-app register`, its usage text and the setup-guide route, so they can't disagree. This task adds the declaration and makes the CLI read it, with no visible change. TASK-005 uses `registrationShape` and `registerCommandLine`.

## Behaviour

- The declaration holds exactly the ten providers and values of the PRD-003 shape table. Env var names are today's `docs/guides/self-hosting.md` §5 names.
- `registerCommandLine`:
  - with stdin lines: `printf '<fmt>' "$ENV1" ["$ENV2"] | docker compose run --rm -T cli kronaut provider-app register <id>` plus ` --client-id <label>` when the shape has a label; `<fmt>` is `%s` for one line and `%s\n%s\n` for two (the two characters backslash and n, as in the self-hosting guide).
  - with no stdin lines: `docker compose run --rm cli kronaut provider-app register <id>` (plus the client id part if a label exists).
  - `null` for a provider without a shape.
- The CLI register command takes `--client-id` exactly when the shape has a label and reads exactly its stdin lines; every message, exit code and stored row is as today.

## Notes

- Today's usage (`apps/server/src/cli.ts`, `usage()`) pads each register line to 74 characters plus one space, so the stdin note starts at column 75; the `discord_bot` line is longer, so it gets exactly one space. Rebuild it from the declaration so the output is unchanged; the fixture tests prove it.
- `usage.test.ts` already runs `cli.ts nope` under `LANG=sk_SK.UTF-8` with a regex; replace that regex with the two literal fixtures and reuse its spawn helper for the error-path tests.
- `provider-apps-command.ts` holds `readStdinSecrets` with the `discord_bot` branch and `registerCommand` with the Bluesky branch; those branches become reads of the shape.
- `cli.ts` is a `src` root file; it may import from `actors/cli` and `base/providers` as today.
