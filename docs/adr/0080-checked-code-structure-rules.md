# ADR-0080: Checked code structure rules

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Code & process
- **Spec:** [Repo layout](../architecture/02-repo-layout.md), [Code structure](../architecture/13-code-structure.md), [Scheduling flow](../architecture/14-scheduling-flow.md), [Web structure](../architecture/15-web-structure.md)

## Context

The structure rules are built and checked, but the architecture chapters were the only record, and those chapters can change in any PR. Agents now build most features. If a rule is just prose, an agent may "fix" a failing check by changing the rule. This ADR makes the rules a one-way door; it changes no code. The chapters keep the details.

## Decision

**The structure rules below are decisions. `pnpm check` enforces them through `tools/lint` and Biome. Loosening one needs a new ADR.**

- **Tiers:** every feature folder sits in a tier folder, `apps/<app>/src/<tier>/<feature>/`. Each tier imports only lower tiers and base folders, never its own tier.
  - Server, top to bottom: `actors`, `flow`, `steps`, `records`, `policy`, `access`, `identity`, `infrastructure`, then `base` ([Scheduling flow](../architecture/14-scheduling-flow.md#direction)).
  - Web, top to bottom: `pages`, `views`, `actions`, `lists`, `composer`, `content`, `records`, then `base` ([Web structure](../architecture/15-web-structure.md#direction)).
  - Source of the order: `TIERS` in [`tools/lint/folders.ts`](../../tools/lint/folders.ts), checked by [`tools/lint/tier-order.ts`](../../tools/lint/tier-order.ts).
- **Imports between features:** every production value import from one feature into another is a line in [`tools/lint/feature-imports.json`](../../tools/lint/feature-imports.json). A new line is a design decision, named in the spec or PR that needs it. No folder loops and no file cycles.
- **Folder size:** at most 25 TypeScript source files per directory under `apps/*/src` and `packages/*/src`, tests and generated files not counted (`FOLDER_LIMIT` in [`tools/lint/structure.ts`](../../tools/lint/structure.ts)).
- **Size limits** (Biome, [`biome.json`](../../biome.json)): 300 lines per source file and 500 per test file, 60 lines and cognitive complexity 15 per function, 4 parameters. No file is exempt.
- **Imports:** relative imports use the `.ts` extension (`useImportExtensions`, [`tools/biome/noRelativeJsImport.grit`](../../tools/biome/noRelativeJsImport.grit)).
- **Package boundaries:** apps depend on packages, never the reverse, and apps never import each other ([Repo layout](../architecture/02-repo-layout.md)). Biome's `noRestrictedImports` rejects a package that imports an app.
- **Where the rules live:** [Code structure](../architecture/13-code-structure.md) and [Web structure](../architecture/15-web-structure.md) say where new code goes and what each check covers. This ADR doesn't copy them; when they disagree with the checks, the checks win and the chapter gets fixed.

## Options considered

- **Chosen:** the decision above.
- Rejected: rules as prose only, without checks. They drift, and an agent can't tell a rule from a suggestion.
- Rejected: an exemption list for files over a limit. An exempt file never gets split, and the list only grows. `CLAUDE.md` says no file is exempt.

## Consequences

- A change to `tools/lint/*.ts`, `tools/biome/**` or `biome.json` that loosens a rule is a one-way door: it needs a new ADR and the maintainer's approval ([ADR-0071](0071-deterministic-merge-gate-for-agent-work.md)). A new line in `feature-imports.json` is not a rule change.
- A new tier changes [`tools/lint/folders.ts`](../../tools/lint/folders.ts) and the tier table of its chapter in the same PR.
- Revisit when: a limit blocks a split that would make the code clearer, or a third app joins `apps/`.
