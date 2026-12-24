# Specs

PRDs and their factory tasks. They work inside the ADRs, the schema and the architecture chapters, never against them ([Sources of truth](../architecture/README.md#sources-of-truth)). The AI factory reads them through [`.factory/config.yaml`](../../.factory/config.yaml).

## Where a spec comes from

The maintainer states an outcome as a GitHub issue labelled `goal`. A planner turns it into a PRD and tasks in a spec PR, and the build reads only what that PR committed ([ADR-0083](../adr/0083-goal-driven-planning.md)).

## Files

- **PRD:** `docs/specs/PRD-NNN-<slug>.md`, numbered in order. The line under the title is `Status: draft`.
- **Task:** `docs/specs/tasks/TASK-NNN-<slug>.md`. Task numbers run on across PRDs, and each task names its PRD in `prd`.
- **Numbers** continue from the highest ever used, deleted files included: `git log --diff-filter=D --name-only -- docs/specs` lists the deleted ones.
- **Templates and schema** live in the AI-factory repo, not here: `templates/PRD.md`, `templates/task.md` and `schemas/task.schema.json`. A task's YAML front matter must validate against that schema.
- **Once its work is on `main`**, a PRD and its tasks are deleted. The merged PR and git history keep them; the code and its tests are the record of what was built. Until then, don't rewrite a task; a change is a new PRD or task.

## Writing a task

- **Fields:** `id`, `prd`, `title`, `kind` (`logic` or `ui`), `depends_on`, `touches`, `interface`, `acceptance`, `if_unsure` and `out_of_scope` are required.
- **`touches`:** every file or glob the task may change, tests included, and nothing else. No glob may match a protected path, even partly.
- **`interface`:** every public signature added or changed, written as it will appear in the code.
- **`acceptance`:** 1 to 5 criteria. Each is observable behaviour, checkable through the public interface: what a user or caller sees. Never an implementation fact, such as "the file no longer contains X".
- **Dependencies:** a task that adds or upgrades a package sets `dependencies_allowed: true` and names it in `new_dependencies`. Only then may it touch a `package.json` (any of them; each is listed by its exact path in `dependency_files`), `pnpm-lock.yaml` or `pnpm-workspace.yaml`, and only their dependency entries.
- **`registry_entries`:** every entry the task adds to or removes from a registry file in `shared_paths`, with the file, the entry and the reason. Here the registry files are `tools/lint/feature-imports.json` (imports between features) and `apps/server/src/base/http/public-routes.json` (the public route snapshot). The registry file must also be in `touches`. A new import between features is a design decision: name it here, never leave it to the builder.
- Quote YAML list items that contain a colon.
- **Code facts:** check every error code, HTTP status, field name, helper name and export, file path and signature that a criterion or `if_unsure` names against `main` before the spec is called ready. Reading the spec again isn't a check. For example, a request that fails the `params`, `query` or `body` schema declared in `defineRoute` answers 400 `invalid_request`, but a handler check that throws `invalid()` or `unprocessable()` (`apps/server/src/base/http/issues.ts`) answers 422 `unprocessable`, even when it parses with a schema of its own, as `posts.list` does.
- **Snapshots:** `__snapshots__/*.snap` files are not in `test_globs`, so the red (Tests) phase may not change them. A task that changes one lists the file in `touches` and says in `if_unsure` that the green (Code) phase updates it with `pnpm exec vitest run -u <test file>`.

## Before a run

- `factory check PRD-NNN --spec <branch> --host-gates` passes. `host_commands.required` is set, so every check and run needs `--host-gates`.
- `delivery.mode: prd` builds every task of a PRD on one branch and opens one pull request into `main`, with the spec and the code. The maintainer reviews and merges that one.
- Under `delivery.mode: task`, task pull requests target `feature/prd-NNN`, which the run creates from `main` when it's missing. With `delivery.auto_merge: false`, each one waits for the maintainer, who merges `feature/prd-NNN` into `main` at the end.
- Switch the mode only between PRDs. Under `prd` mode a build starts from the spec commit and rebases onto `main`, so code already on `feature/prd-NNN` is not in it.

## Docs change at spec time

- `docs/**` and every other path in `protected_paths` are closed to build agents. The runner also always closes `.factory/**`, `.claude/**` and `.git`.
- **Dependency files** (every `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`) are protected and listed in `dependency_files`: only a task with `dependencies_allowed` may change them, and then only their dependency entries.
- **A new workspace package** (a new `apps/*/package.json` or `packages/*/package.json`) needs `dependencies_allowed` too, because the globs for both folders are protected. Its spec PR also adds the new manifest's exact path to `dependency_files`, `shared_paths` and `protected_paths`, so later tasks only get to change its dependency entries.
- **Other shared files stay open** on purpose: migrations and the registry files.
- **CODEOWNERS** still holds a task that touches a migration, a dependency file or another one-way-door path from ADR-0071 for the maintainer.
- So any doc, ADR or other protected change a PRD needs is made while writing the spec, in its own PR, and merges before the tasks start.

## Translations

Every user-visible string goes through Paraglide in en, sk and cs (`packages/i18n`). Pick the catalogue by where the string is shown:

| Catalogue | Paraglide project | Used for |
|---|---|---|
| `messages/{en,sk,cs}.json` | `project.inlang` → `src/paraglide` | The shell and shared web UI, and what the server shares with it: notification lines, provider error reasons |
| `messages/mail/{en,sk,cs}.json` | `mail.inlang` → `src/paraglide-mail` | Text that only the server shows: emails and the data deletion status page; never in the browser |
| `messages/<group>/{en,sk,cs}.json` | `<group>.inlang` → `src/paraglide-<group>` | One web route group each, listed as `ROUTE_GROUPS` in `packages/i18n/i18n.config.ts` |
| `messages/cli/{en,sk,cs}.json` | `cli.inlang` → `src/paraglide-cli` | The owner CLI |

- A web file imports a group catalogue only if every route that loads it belongs to that group (checked by `apps/web/src/i18n/route-catalogs.test.ts`; see [Web structure](../architecture/15-web-structure.md#wiring)).
- The `src/paraglide*` folders are generated and committed. A task that adds messages lists both the catalogue files and the generated folder in `touches`.
