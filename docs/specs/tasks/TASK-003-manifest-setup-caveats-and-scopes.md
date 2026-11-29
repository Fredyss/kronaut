---
id: TASK-003
prd: PRD-003
title: Add setupCaveats and auth.scopes to the manifest, checked by conformance
kind: logic
depends_on: []
touches:
  - packages/core/src/provider-contract.ts
  - packages/providers/src/_kit/conformance.ts
  - packages/providers/src/_kit/conformance.test.ts
  - packages/providers/src/registry.test.ts
  - packages/providers/src/instagram/manifest.ts
  - packages/providers/src/instagram/oauth.ts
  - packages/providers/src/x-com/manifest.ts
  - packages/providers/src/x-com/oauth.ts
  - docs/architecture/03-provider-contract.md
interface:
  - module: packages/core/src/provider-contract.ts
    change: add
    signature: "export const SETUP_CAVEAT_KINDS = ['app_review', 'business_verification', 'paid_usage', 'test_mode_token_expiry', 'legal_entity'] as const;"
  - module: packages/core/src/provider-contract.ts
    change: add
    signature: "export type SetupCaveatKind = (typeof SETUP_CAVEAT_KINDS)[number];"
  - module: packages/core/src/provider-contract.ts
    change: add
    signature: "export interface SetupCaveat { readonly kind: SetupCaveatKind; readonly checked: string }"
  - module: packages/core/src/provider-contract.ts
    change: modify
    signature: "ProviderManifest gains `readonly setupCaveats?: readonly SetupCaveat[];` and `auth.scopes?: readonly string[]`"
  - module: packages/providers/src/_kit/conformance.ts
    change: modify
    signature: "export function conformanceProblems(manifest: ProviderManifest, runtime: ProviderRuntime): string[] (unchanged signature; new problems appended)"
acceptance:
  - 'SETUP_CAVEAT_KINDS equals exactly ["app_review", "business_verification", "paid_usage", "test_mode_token_expiry", "legal_entity"] and is exported from @kronaut/core; ProviderManifest accepts optional setupCaveats and auth.scopes, and every existing manifest type-checks unchanged.'
  - 'conformanceProblems appends, after all of today''s problems, for each caveat in manifest order "setup caveat <kind>: unknown kind" (kind not in SETUP_CAVEAT_KINDS), "setup caveat <kind>: checked <checked> is not an ISO date" (for example "2026-1-05" and "2026-02-30"), "setup caveat <kind>: listed twice" (each repeat after the first), then "auth scopes must be non-empty and unique" when auth.scopes is present and empty, holds an empty string or repeats a value; a manifest with valid caveats and scopes gets [] and the existing "reports every inconsistency" case lists the new strings last.'
  - 'The instagram manifest declares setupCaveats [{kind: "app_review", checked: "2026-10-23"}, {kind: "business_verification", checked: "2026-10-23"}] and auth.scopes ["instagram_business_basic", "instagram_business_content_publish", "instagram_business_manage_comments", "instagram_business_manage_insights"]; the x_com manifest declares [{kind: "paid_usage", checked: "2026-11-23"}] and ["tweet.read", "tweet.write", "users.read", "media.write", "offline.access"]; registry.test.ts asserts that only instagram and x_com declare either field, with exactly these values, and that every provider still passes conformance.'
  - Each scope list is written once, in its manifest; instagram/oauth.ts and x-com/oauth.ts export SCOPES read from the manifest, so the Instagram authorize URL scope parameter, the X authorize URL scope parameter and X's scope_missing check are unchanged and every existing Instagram and X test passes without edits.
  - Every manifest's availability (including caveatKey) is unchanged, docs/architecture/03-provider-contract.md documents auth.scopes and setupCaveats (kinds, checked date, conformance, ADR-0073), and `pnpm check` passes.
if_unsure:
  - Follow the existing optional manifest fields (workspaceApps, dataRetention) for placement, naming style and how conformance reports them.
  - Validate the date as /^\d{4}-\d{2}-\d{2}$/ plus a real calendar day; do not compare it with today.
  - Keep manifests browser-safe; the scope literal moves into manifest.ts, and oauth.ts imports it from there, never the other way round.
  - Keep SCOPES exported from oauth.ts under the same name so runtime.ts, connect.ts, comment.ts and analytics.ts need no change.
  - PUBLISH_SCOPE, COMMENTS_SCOPE and INSIGHTS_SCOPE stay exported from instagram/oauth.ts with their values; they may keep their literals.
  - If a facts date or value you read in docs/reference/provider-facts.md differs from this task, stop and report instead of picking one.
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

Part of [PRD-003](../PRD-003-provider-setup-guides.md), sections Data and Interfaces. ADR-0073 makes setup caveats manifest data (amending ADR-0036) and says the guide shows the scopes "from the manifest". The manifest has no scopes today; they live as `SCOPES` in each provider's `oauth.ts`. This task adds both optional fields, checks them in the conformance kit, and fills them for Instagram and X. TASK-005 reads them.

## Behaviour

- `setupCaveats` names caveats an owner meets while creating the developer app; it never replaces `availability.caveatKey`.
- Conformance problems are appended in this order: caveat problems in manifest order (unknown kind, then bad date, then duplicate, per caveat as they apply), then the scopes problem.
- Facts behind the values: `docs/reference/provider-facts.md` line 7 (Instagram section re-verified 2026-10-23) and line 61 (App Review only beyond own accounts; going live needs Business Verification); line 498 (X verified 2026-11-23) and line 499 (pay per use from the app's credit balance).

## Notes

- `packages/core/src/provider-contract.ts` already exports a value list (`PREVIEW_ARCHETYPES`); follow it.
- `packages/providers/src/_kit/conformance.ts` is 79 lines; a small `setupProblems(manifest)` function next to `retentionProblems` keeps it under the limits.
- `instagram/oauth.ts` today declares `SCOPES` with `as const`; the runtime only joins and checks it, so a `readonly string[]` from the manifest is enough. Keep the order.
- `registry.test.ts` already pins `workspaceApps` to `x_com`; add the new assertions there.
