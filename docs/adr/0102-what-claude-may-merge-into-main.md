# ADR-0102: What Claude may merge into main

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Code & process
- **Amends:** [ADR-0071](0071-deterministic-merge-gate-for-agent-work.md) ("any other PR into `main`: the maintainer reviews and merges, always", and in its `main` ruleset the one approval on every PR and the approval of the most recent push) and [ADR-0083](0083-goal-driven-planning.md) ("Merging is unchanged"). The gate for task PRs into `feature/*` stays as it is.
- **Enforced by:** nothing yet, so it isn't in effect. See "When it starts".

## Decision

Claude may merge a pull request into `main` only when every condition below holds. Every other pull request is the maintainer's. A file on no list is the maintainer's too, so a new folder starts out closed.

**1. Every changed file is on this list.** For a renamed file, both paths count.

| Area | Open to Claude | Except |
|---|---|---|
| Docs | `docs/architecture/02-repo-layout.md`, `docs/architecture/09-roadmap.md` | |
| Web screens, under `apps/web/src/` | `actions/notifications/**`, `content/tags/**`, `lists/system/**`, `pages/analytics-page/**`, `pages/shell/**`, `records/analytics/**`, `records/onboarding/**`, `records/theme/**`, `views/comments/**` | `lists/system/provider-apps/**`, `lists/system/status.ts`, `pages/shell/app-shell.tsx`, `records/analytics/roles.ts` |
| Texts | `packages/i18n/messages/analytics/**`, `packages/i18n/src/paraglide-analytics/**` | |
| New tests | a new `*.test.ts` or `*.test.tsx` file anywhere | under a one-way-door path of ADR-0071 or `packages/db/**` |

**2. It is one of four kinds,** named in the PR body: a bug fix, tests, docs, or work whose spec the maintainer merged. It changes at most 400 lines, added and removed, test files aside; only work with a merged spec may be larger. The reviewer confirms the kind; if it disagrees, the PR is the maintainer's.

**3. Every CI check is green** on the head commit, no review thread is open, and the branch contains the newest `main`. When `main` moves, the branch is updated, and the update gets fresh checks and a fresh review.

**4. The fresh-session review of the head commit says `OK`.** At most one earlier review said `Needs changes`, and none said `Block`. So a PR that isn't clean after two rounds is the maintainer's. A new PR doesn't start the count again: if it shares a branch, a commit or a changed file with a PR of Claude's that was closed unmerged in the last 30 days, it is the maintainer's.

**5. Claude's identity opened it, and only Claude's identity or the maintainer pushed to its branch,** which is in this repository. The author named in a commit doesn't count, because anyone can type it. A PR from a contributor, a fork or a dependency bot is the maintainer's.

**Always the maintainer's,** apart from the new test files above. Opening one of these needs a new ADR:

| What | Where it lives today |
|---|---|
| Decisions, plans and the rules of review | `docs/adr/**`, `docs/specs/**`, `docs/GOAL.md` |
| Security docs, and docs that say how closed code must behave or how to set up servers and keys | `SECURITY.md`, everything in `docs/architecture/**`, `docs/reference/**` and `docs/guides/**` that the open list doesn't name |
| Sign-in, keys and stored credentials | `apps/server/src/identity/**`, `apps/server/src/infrastructure/credentials/**`, `apps/server/src/base/crypto/**`, `packages/credentials/**`, `packages/egress/**`; in `apps/web/src/`: `records/{auth,webhooks,workspace-apps}/**`, `lists/api-keys/**`, `lists/system/provider-apps/**`, `pages/settings/**`, `pages/shell/app-shell.tsx` (it signs out) |
| Permissions and approvals | `apps/server/src/{access,policy}/**`, `apps/server/src/steps/approvals/**`, `packages/core/**`, every `routes.ts` under `apps/server/src/`; in `apps/web/src/`: `views/approvals/**`, `records/{approval-policy,standing-approvals}/**`, `lists/system/status.ts`, `records/analytics/roles.ts` |
| Public pages and links | `apps/server/src/base/http/**`, `apps/server/src/actors/review-links/**`, `apps/server/src/infrastructure/review-link/**`, `apps/web/src/views/review/**` |
| Every database change | `packages/db/**` |
| What gets published, where and when | `apps/server/src/steps/publish/**`, `apps/server/src/flow/**`, `packages/{providers,compose,media}/**`, `apps/web/src/composer/**`, `apps/web/src/views/calendar/**`, `apps/web/src/base/locale/**` (it sets the time zone a post is planned in) |
| Parts that sign-in, approval and review screens share | `packages/ui/**`, `apps/web/src/base/{api,ui}/**`, `apps/web/src/styles.css` |
| Setup, dependencies, checks and Claude's settings | every one-way-door path of ADR-0071 not named above, `.factory/**`, `apps/server/e2e/**` |

**GitHub holds it, not Claude's judgment:**
- **A required status on `main`, `kronaut/merge`.** It is `success` when a script finds all five conditions met, or when the maintainer approved the head commit. The script comes from `main`, never from the PR, and passes only a PR whose base is `main`.
- **A pass doesn't outlive its reasons.** The script runs again on every push to the PR or to `main`, and on every review, thread, PR body or base change, and takes its `success` back when a condition no longer holds. `main` also requires resolved threads by itself. Only one PR at a time holds a `success` from the script, so two of Claude's PRs can't each pass alone and break `main` together.
- **No Claude session can set that status.** The script runs in a workflow on `main`, under a third GitHub App whose key only that workflow can read, and the ruleset accepts the status from that App alone. The reviewer App gives the verdict of condition 4 and nothing more.
- **`.github/CODEOWNERS` keeps ADR-0071's list and doesn't grow.** The `feature/*` gate reads the same file, so a longer list would make task PRs wait too. `main` asks for the owner's approval of those paths as well, and every push dismisses an earlier approval, so an approval always covers the commit that merges.
- **The maintainer is never locked out.** GitHub lets nobody approve their own PR, so the maintainer's account alone may bypass the `main` ruleset, through a pull request. No App may.
- **Claude only turns on auto-merge.** GitHub merges, so the record shows which merges were Claude's.

**When it starts.** All of these must hold first. Until then the maintainer merges every PR into `main`:
1. Claude works under its own GitHub identity, and no Claude session, in the cloud or on a laptop, can approve or merge as the maintainer. Creating the Apps isn't enough while a session still acts through the maintainer's account.
2. The reviewer App and the rulesets are live, and `kronaut/merge` is required. At first it passes only on the maintainer's approval.
3. A trial PR on the list shows that the script would pass it, and one that touches a single file off the list shows that it waits.
4. The maintainer merges the change that lets the script pass a PR on its own. From then on a repository variable that only the maintainer can change turns it off at once, without a merge. Turned off, the script passes nothing on its own and takes back what it passed.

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
