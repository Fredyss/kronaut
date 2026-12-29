# ADR-0102: What Claude may merge into main

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Code & process
- **Amends:** [ADR-0071](0071-deterministic-merge-gate-for-agent-work.md) ("any other PR into `main`: the maintainer reviews and merges, always", and in its `main` ruleset the one approval on every PR and the approval of the most recent push) and [ADR-0083](0083-goal-driven-planning.md) ("Merging is unchanged"). The gate for task PRs into `feature/*` stays as it is.
- **Enforced by:** nothing yet, so it isn't in effect. See "When it starts".

## Decision

Claude may merge a pull request into `main` only when every condition below holds. Every other pull request is the maintainer's. A file on no list is the maintainer's too, so a new folder starts out closed. Inside an open folder it starts out open, so whoever adds a sensitive one there closes it in the same PR.

**1. Every changed file is on this list.** For a renamed file, both paths count.

| Area | Open to Claude | Except |
|---|---|---|
| Docs | `docs/architecture/09-roadmap.md` | |
| Web screens, under `apps/web/src/` | `actions/notifications/**`, `content/tags/**`, `lists/system/**`, `pages/analytics-page/**`, `pages/shell/**`, `records/analytics/**`, `records/onboarding/**`, `views/comments/**` | `lists/system/provider-apps/**`, `lists/system/status.ts`, `pages/shell/app-shell.tsx`, `records/analytics/roles.ts` |
| Texts | `packages/i18n/messages/analytics/**`, `packages/i18n/src/paraglide-analytics/**` | |
| New tests | a new `*.test.ts` or `*.test.tsx` file anywhere | under a one-way-door path of ADR-0071 or `packages/db/**` |

A PR that deletes an existing test file, or removes lines from one, is the maintainer's, in the open folders too.

**2. It is one of four kinds,** named in the PR body: a bug fix, tests, docs, or work whose spec the maintainer merged. It changes at most 400 lines, added and removed, test files aside; only work with a merged spec may be larger. A PR whose kind is wrong can't get `OK` from the reviewer, a changed kind needs a fresh review, and the script finds the merged spec on `main` itself.

**3. Every CI check is green** on the head commit, no review thread is open, and the branch contains the newest `main`. When `main` moves, the branch is updated, and the update gets fresh checks and a fresh review.

**4. The fresh-session review of the head commit says `OK`,** and it comes from ADR-0071's reviewer identity, which no session that builds can use. At most one earlier review said `Needs changes`, and none said `Block`. So a PR that isn't clean after two rounds is the maintainer's. A new PR doesn't start the count again: if it shares a branch, a commit or a changed file with a PR of Claude's that was closed unmerged in the last 30 days, or that is open and already the maintainer's under this condition, it is the maintainer's too.

**5. Claude's identity opened it, and only Claude's identity or the maintainer pushed to its branch,** which is in this repository. The author named in a commit doesn't count, because anyone can type it. A PR from a contributor, a fork or a dependency bot is the maintainer's.

**Always the maintainer's,** apart from the new test files above. Opening one of these needs a new ADR:

| What | Where it lives today |
|---|---|
| Decisions, plans and the rules of review | `docs/adr/**`, `docs/specs/**`, `docs/GOAL.md` |
| Security docs, and docs that say how closed code must behave or how to set up servers and keys | `SECURITY.md`, everything in `docs/architecture/**`, `docs/reference/**` and `docs/guides/**` that the open list doesn't name |
| Sign-in, keys and stored credentials | `apps/server/src/identity/**`, `apps/server/src/infrastructure/credentials/**`, `apps/server/src/base/crypto/**`, `packages/credentials/**`, `packages/egress/**`; in `apps/web/src/`: `records/{auth,workspace-apps}/**`, `lists/{api-keys,webhooks}/**`, `lists/system/provider-apps/**`, `pages/settings/**`, `pages/shell/app-shell.tsx` (it signs out) |
| Permissions and approvals | `apps/server/src/{access,policy}/**`, `apps/server/src/steps/approvals/**`, `packages/core/**`, every `routes.ts` under `apps/server/src/`; in `apps/web/src/`: `views/approvals/**`, `records/{approval-policy,standing-approvals}/**`, `lists/system/status.ts`, `records/analytics/roles.ts` |
| Public pages and links | `apps/server/src/base/http/**`, `apps/server/src/actors/review-links/**`, `apps/server/src/infrastructure/review-link/**`, `apps/web/src/views/review/**` |
| Every database change | `packages/db/**` |
| What gets published, where and when | `apps/server/src/steps/publish/**`, `apps/server/src/flow/**`, `packages/{providers,compose,media}/**`, `apps/web/src/composer/**`, `apps/web/src/views/calendar/**`, `apps/web/src/base/locale/**` (it sets the time zone a post is planned in) |
| Parts that sign-in, approval and review screens share | `packages/ui/**`, `apps/web/src/records/theme/**`, `apps/web/src/base/{api,ui}/**`, `apps/web/src/styles.css` |
| Setup, dependencies, checks and Claude's settings | every one-way-door path of ADR-0071 not named above, `.factory/**`, `apps/server/e2e/**` |

**GitHub holds it, not Claude's judgment.** How is designed in [issue 357](https://github.com/Fredyss/kronaut/issues/357), in its own reviewed PR. Whatever the design, these must be true:
- A script from `main` checks the conditions, and `main` accepts its result as a required status. No Claude session can set that status or read the key behind it.
- A pass covers one commit and the `main` it was checked against. When a condition stops holding or `main` moves, the PR can't merge on the old pass.
- Every other PR needs the maintainer's approval of the commit that merges, except one that the maintainer opened and where every push was the maintainer's.
- The maintainer can turn it off without a merge, and turning it off also stops PRs that already passed.
- The gate for `feature/*` doesn't change, `.github/CODEOWNERS` included.
- The record shows which merges were Claude's.

**When it starts.** All of these must hold first. Until then the maintainer merges every PR into `main`:
1. Claude works under its own GitHub identity, and no Claude session, in the cloud or on a laptop, can approve, merge or bypass a rule as the maintainer. Creating a GitHub App isn't enough while a session still acts through the maintainer's account.
2. The reviewer identity and the design are live, and trial PRs show each line above, a PR that touches a single file off the list included.
3. The maintainer merges the change that turns it on. The same change sets this ADR to Accepted, with what the design taught.

## Why

The maintainer doesn't want to approve routine work, and doesn't want Claude trying things on `main` that leak or break. An exact list serves both only if a machine can check it, and only if Claude can't pass for the maintainer.

Server code stays closed even for small fixes. A one-line query change there can show one workspace's data to another, and a path can't tell that change from a harmless one.

The list starts very small. None of the last 100 pull requests merged into `main` as of 23 December 2026 had only files on it, because most work reaches permissions, publishing or the checks. Fewer approvals come first from ADR-0071's feature branches, where one approval covers a whole feature.

## Rejected

- **A list of closed paths, with everything else open.** A new folder would be open until someone remembered to close it.
- **Let Claude judge whether a change is safe.** Not repeatable, and a planted text could steer it.
- **Start now under the maintainer's account.** GitHub couldn't tell Claude's approval from the maintainer's, so nothing would hold the list.
- **Open the calendar and the composer.** They decide what goes out and when.
- **Hold the list with `CODEOWNERS`.** It would also stop the task PRs of feature branches, and it can't see a PR's size, kind or reviews.

## Revisit when

Twenty pull requests have merged this way without a revert or a follow-up fix, or three months have passed with almost none on the list. Then widen it from what the maintainer approved unchanged.
