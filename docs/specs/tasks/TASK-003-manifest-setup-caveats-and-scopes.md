---
id: TASK-003
prd: PRD-003
title: Add setupCaveats and auth.scopes to the manifest, checked by conformance
kind: logic
depends_on: []
touches:
  - packages/core/src/setup-caveats.ts
  - packages/core/src/provider-contract.ts
  - packages/core/src/index.ts
  - packages/core/src/index.test.ts
  - packages/providers/src/_kit/conformance.ts
  - packages/providers/src/_kit/conformance.test.ts
  - packages/providers/src/registry.test.ts
  - packages/providers/src/instagram/manifest.ts
  - packages/providers/src/instagram/oauth.ts
  - packages/providers/src/x-com/manifest.ts
  - packages/providers/src/x-com/oauth.ts
  - docs/architecture/03-provider-contract.md
interface:
  - module: packages/core/src/setup-caveats.ts
    change: add
    signature: "export const SETUP_CAVEAT_KINDS = ['app_review', 'business_verification', 'paid_usage', 'test_mode_token_expiry', 'legal_entity', 'login_availability'] as const;"
  - module: packages/core/src/setup-caveats.ts
    change: add
    signature: "export type SetupCaveatKind = (typeof SETUP_CAVEAT_KINDS)[number];"
  - module: packages/core/src/setup-caveats.ts
    change: add
    signature: "export interface SetupCaveat { readonly kind: SetupCaveatKind; readonly checked: string }"
  - module: packages/core/src/index.ts
    change: modify
    signature: "export * from './setup-caveats.ts';"
  - module: packages/core/src/provider-contract.ts
    change: modify
    signature: "ProviderManifest gains `readonly setupCaveats?: readonly SetupCaveat[];` (type imported from ./setup-caveats.ts) and `auth.scopes?: readonly string[]`"
  - module: packages/providers/src/instagram/manifest.ts
    change: add
    signature: "export const INSTAGRAM_SCOPES = ['instagram_business_basic', 'instagram_business_content_publish', 'instagram_business_manage_comments', 'instagram_business_manage_insights'] as const;"
  - module: packages/providers/src/x-com/manifest.ts
    change: add
    signature: "export const X_SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access'] as const;"
  - module: packages/providers/src/_kit/conformance.ts
    change: modify
    signature: "export function conformanceProblems(manifest: ProviderManifest, runtime: ProviderRuntime): string[] (unchanged signature; new problems appended)"
acceptance:
  - 'SETUP_CAVEAT_KINDS equals exactly ["app_review", "business_verification", "paid_usage", "test_mode_token_expiry", "legal_entity", "login_availability"], lives in packages/core/src/setup-caveats.ts and is exported from @kronaut/core; index.test.ts lists "SETUP_CAVEAT_KINDS" in its default .sort() position (between "SELF_ACTION" and "STATE_REASONS"); ProviderManifest accepts optional setupCaveats and auth.scopes, and every existing manifest type-checks unchanged.'
  - 'conformanceProblems appends, after all of today''s problems, for each caveat in manifest order "setup caveat <kind>: unknown kind" (kind not in SETUP_CAVEAT_KINDS), "setup caveat <kind>: checked <checked> is not an ISO date" (for example "2026-1-05" and "2026-02-30"), "setup caveat <kind>: listed twice" (each repeat after the first), then "auth scopes must be non-empty and unique" when auth.scopes is empty, holds the empty string "" or repeats a value; a manifest with valid caveats and scopes gets [] and the existing "reports every inconsistency" case lists the new strings last.'
  - 'The instagram manifest declares setupCaveats [{kind: "login_availability", checked: "2026-10-23"}, {kind: "app_review", checked: "2026-10-23"}, {kind: "business_verification", checked: "2026-10-23"}] and auth.scopes INSTAGRAM_SCOPES; the x_com manifest declares [{kind: "paid_usage", checked: "2026-11-23"}] and auth.scopes X_SCOPES; registry.test.ts asserts that only instagram and x_com declare either field, with exactly these values, and that every provider still passes conformance; it also asserts, for every provider that declares auth.scopes, that the `scope` parameter of its runtime''s connectStart authorizationUrl, split on commas and spaces, equals auth.scopes in order.'
  - Each scope list is written once, as the named const in its manifest.ts; instagram/oauth.ts and x-com/oauth.ts keep `export const SCOPES` as that const, so the Instagram authorize URL scope parameter, the X authorize URL scope parameter and X's scope_missing check are unchanged and every existing Instagram and X test passes without edits.
  - Every manifest's availability (including caveatKey) is unchanged, docs/architecture/03-provider-contract.md documents auth.scopes and setupCaveats (the six kinds, checked date, conformance, ADR-0073), provider-contract.ts stays under 300 lines, and `pnpm check` passes.
if_unsure:
  - Follow media-limits.ts and provider-analytics.ts for a small core module that provider-contract.ts imports types from; export the new module from index.ts with `export * from './setup-caveats.ts'`.
  - In index.test.ts insert only 'SETUP_CAVEAT_KINDS' at its default .sort() position; change nothing else in the list.
  - Follow the existing optional manifest fields (workspaceApps, dataRetention) for placement, naming style and how conformance reports them.
  - Validate the date as /^\d{4}-\d{2}-\d{2}$/ plus a real calendar day; do not compare it with today.
  - 'The scope check refuses exactly three things: an empty list, an entry equal to '''' and a repeated entry; nothing else (no pattern, no length limit). ADR-0073 pins this shape.'
  - Keep manifests browser-safe. manifest.ts exports the named literal const and uses it as auth.scopes; oauth.ts sets `export const SCOPES = INSTAGRAM_SCOPES` (X - X_SCOPES) imported from ./manifest.ts, without `?? []` or `!`; never import oauth.ts from manifest.ts.
  - 'Keep SCOPES exported from oauth.ts under the same name; its consumers are instagram/runtime.ts, x-com/connect.ts and x-com/oauth.ts, which need no change. comment.ts and analytics.ts import only the *_SCOPE constants and don''t change.'
  - PUBLISH_SCOPE, COMMENTS_SCOPE and INSIGHTS_SCOPE stay exported from instagram/oauth.ts with their values; they may keep their literals.
  - If a facts date or value you read in docs/reference/provider-facts.md differs from this task, stop and report instead of picking one.
  - 'A duplicate caveat is a repeated kind, whatever its checked date; an unknown kind is reported the same way per occurrence.'
  - 'The conformance fixture adds setupCaveats [{ kind: ''nope'' as SetupCaveatKind, checked: ''2026-02-30'' }, { kind: ''nope'' as SetupCaveatKind, checked: ''2026-02-30'' }] and auth.scopes ['''', ''a'', ''a''] to the "reports every inconsistency" case.'
  - 'The calendar check is the regex first, then Temporal.PlainDate.from(value, { overflow: ''reject'' }) inside try/catch.'
  - 'In docs/architecture/03-provider-contract.md, put the auth.scopes bullet after auth.instanceScoped and auth.connectPicker, and setupCaveats next to Workspace apps and Data retention, in their style.'
  - 'Placement: setupCaveats goes right after workspaceApps? in the ProviderManifest interface and after the last optional flag in each manifest; scopes goes last in auth, after connectPicker.'
  - 'In registry.test.ts, "declares" means the field is !== undefined, as the manualOnly and workspaceApps tests check.'
  - 'The URL-match test calls runtime.connectStart(testBaseContext(scriptedHttp([])), { app: { clientId: ''client-1'', clientSecret: ''secret-1'', publicBaseUrl: ''https://kronaut.example.test/'' }, redirectUri: ''https://kronaut.example.test/v1/oauth/callback'', state: ''state-1'' }) with helpers from ./_kit/testing.ts (as x-com/connect.test.ts does), for each manifest with auth.scopes defined, splitting the scope parameter with /[ ,]+/. Do not add a rule requiring auth.scopes for every oauth provider (batch 2).'
out_of_scope:
  - Changing any file outside touches.
  - Adding setupCaveats or auth.scopes to any provider other than instagram and x_com.
  - Changing availability.caveatKey or any availability message.
  - Editing docs/reference/provider-facts.md or any ADR.
  - Exposing the fields through a route or the web (TASK-005, TASK-006, TASK-008).
dependencies_allowed: false
---

# TASK-003: Add setupCaveats and auth.scopes to the manifest, checked by conformance

## Context

Part of [PRD-003](../PRD-003-provider-setup-guides.md), sections Data and Interfaces. ADR-0073 makes setup caveats manifest data and adds the optional field `auth.scopes`, both amending ADR-0036. The manifest has no scopes today; they live as `SCOPES` in each provider's `oauth.ts`. This task adds both optional fields, checks them in the conformance kit, and fills them for Instagram and X. TASK-005 reads them.

## Behaviour

- `setupCaveats` names caveats an owner meets while creating the developer app; it never replaces `availability.caveatKey`.
- `login_availability` warns that the network may not offer its login product to a new app.
- Conformance problems are appended in this order: caveat problems in manifest order (unknown kind, then bad date, then duplicate, per caveat as they apply), then the scopes problem.
- Facts behind the values, all in `docs/reference/provider-facts.md`:
  - Instagram: line 7 (section re-verified 2026-10-23); lines 8–9 (Setup status: new apps may not be able to set up Instagram Login) → `login_availability`; line 61 (App Review only beyond own accounts; going live needs Business Verification) → `app_review`, `business_verification`.
  - X: line 498 (verified 2026-11-23) and line 499 (pay per use from the app's credit balance) → `paid_usage`.

## Notes

- `packages/core/src/provider-contract.ts` has 293 non-blank lines; the new kinds and types go in `setup-caveats.ts` so it stays under the 300-line limit. Only the two optional fields and a type import are added to it.
- `packages/core/src/index.test.ts` pins the sorted runtime export list; `SETUP_CAVEAT_KINDS` is the one new runtime name.
- `packages/providers/src/_kit/conformance.ts` is 79 lines; a small `setupProblems(manifest)` function next to `retentionProblems` keeps it under the limits.
- `instagram/oauth.ts` today declares `SCOPES` with `as const`; the named const in the manifest keeps that tuple type, so the runtime code needs no change. Keep the order.
- `registry.test.ts` already pins `workspaceApps` to `x_com`; add the new assertions there.
