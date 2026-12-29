# TypeScript rules

How to write TypeScript in Kronaut, with an example to avoid and one to prefer. Rules marked **checked** fail `pnpm check`; the rest are for review. Where a file goes and how features import each other is in [Code structure](../architecture/13-code-structure.md). Size limits and invariants are in [`CLAUDE.md`](../../CLAUDE.md).

## Few exports per file

**Checked:** a source file under `apps/*/src` or `packages/*/src` exports at most 10 values: functions, constants and classes, re-exports included.

Export only what another file uses, and give each file one purpose. A small surface is easier to learn, and it leaves the rest free to change. Past the limit, split by concept, as you would for a folder. Don't move code out only to pass the check.

```ts
// Avoid: one file for every kind of job
export async function enqueuePublish() {}
export async function enqueueMediaImport() {}
export async function enqueueSecurityNotice() {}

// Prefer: destination-jobs.ts, media-jobs.ts and security-notice-jobs.ts
export async function enqueueMediaProcess() {}
export async function enqueueMediaImport() {}
```

Types don't count. A package's `src/index.ts` is its public surface and has no limit; tests, testing helpers and generated files are outside the check too. `tools/lint/exports.test.ts` holds the cases.

## No hidden `any`

**Checked:** oxlint's five `no-unsafe-*` rules. Tests, testing helpers, `apps/server/e2e` and `tools/` are outside them.

Biome already refuses a written `any`. Some library calls return one without saying so, among them `JSON.parse` and `Object.getPrototypeOf`, and it switches type checking off for everything it touches. Take the value as `unknown`, or parse it with a schema.

```ts
// Avoid: a misspelled property compiles
const reply = JSON.parse(text);

// Prefer: the schema proves the shape
const reply = Reply.parse(JSON.parse(text));

// Prefer, when only one check is needed
const proto: unknown = Object.getPrototypeOf(value);
```

## Outcomes as unions with a `kind`

Give each outcome its own member with only its own fields. The compiler then refuses a field that doesn't belong, and a `switch` that misses a case (checked).

```ts
// Avoid: which fields go together?
interface Failure {
  code?: string;
  resetAt?: Temporal.Instant;
}

// Prefer
type Failure =
  | { readonly kind: 'permanent'; readonly code: string }
  | { readonly kind: 'rate_limited'; readonly resetAt: Temporal.Instant };
```

`ProviderError` in `packages/core/src/provider-error.ts` is the model.

## Lists as `as const`

Derive the type from the list, so the two can't drift apart. Enums don't compile here (`erasableSyntaxOnly`).

```ts
// Avoid: a new role needs two edits
type Role = 'main' | 'comment';
const ROLES: Role[] = ['main', 'comment'];

// Prefer
const ROLES = ['main', 'comment'] as const;
type Role = (typeof ROLES)[number];
```

## Named exports

A named export keeps one name everywhere and is easy to search for. Use a default export only where a tool or `lazy()` needs one: tool configs and the composer parts that load on demand.

## `interface` for objects, `type` for the rest

Use `interface` for the shape of an object, and `type` for unions and types built from other types. Mark fields `readonly` unless the code changes them.

## Sources

Checked on 2026-12-24. The limit of 10 is Kronaut's own; no source names a number.

- [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html): small exported surface, named exports, interfaces for objects.
- [Codebase design](https://www.aihero.dev/skills-codebase-design.md) by Matt Pocock: much behaviour behind a small interface.
- [Avoiding anys](https://typescript-eslint.io/blog/avoiding-anys/) by typescript-eslint: where a hidden `any` comes from, and the rules that catch it.
