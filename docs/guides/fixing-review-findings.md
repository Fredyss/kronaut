# Fixing review findings

19 of 44 PRs between #202 and #245 needed three or more review rounds, and in several of them the next round's finding came from the previous fix. The causes repeat, so each rule below names one cause and what holds it: a step to take before pushing, or a check the push runs.

## 1. Fix the class, not the instance

A finding names one case. The same bug usually sits in that case's siblings.

- Before pushing a fix, list the siblings:
  - the other branches and error kinds of the same function;
  - the other callers of what you changed;
  - the same step in the other providers or routes.
- Fix or rule out each one. Say in the commit body which siblings you checked.

*Seen in:*
- #244: four rounds on one revoke function: the fresh token, then the network retry, then the refresh, then `app_config`.
- #206: the cancel/cap fix, then the reaper `sending` case, then the reaper retry.
- #237: `asap` fixed, then `instant` at now.

## 2. Every fixed branch gets a test that fails without the fix

- Write the test for the exact case the finding names. Check that it fails on the old code.
- Put the assertion in the test about that case. An assertion pasted into a neighbouring test checks the wrong case and breaks CI (#244: a binding assertion landed in the unbound test and broke CI on #245).
- In a db test, an `update` in the setup asserts that it changed a row. A setup that silently changes nothing makes the test pass for the wrong reason (#234).

## 3. A doc edit re-reads the whole doc

ADRs, specs, guides and PR bodies drifted in every round: one line was fixed and a neighbouring line now contradicted it.
- #204: lines 40, 50 and 57 of ADR-0084 contradicted each other.
- #243: round 2's P2s came from round 1's rewrite.

After editing a doc, read it top to bottom against the change. Every state and transition it names must still agree:
- cancel, revoke, edit, reschedule;
- key vs person, bound vs unbound;
- with and without a scheduled time.

## 4. The PR body says what is true at HEAD

After every push, re-read the PR body against the head commit.
- Review and Evidence sections name the commit they refer to.
- A "fixed" claim names the fixing commit.
- A reverted fix is removed from the body. In #218 the body claimed a fix that a revert had undone.

## 5. The client shows only what the server will accept

When the web app guesses a state the server decides, the guess goes stale and the button fails. Seen in:
- #218, #220: unsaved edits lost on remount.
- #217: a grant offered on keys without `posts:schedule`.
- #245: the composer's own guess of "bound".

Read the state from the server, or act on the server's answer to an attempt. Don't rebuild the state from neighbouring fields.

## 6. Every failure maps to an outcome on purpose

A catch-all branch turns an unexpected error into success, a retry or a 500. Seen in:
- #244: verify read an unfinished upload as absent, and the revoke retried through a rotated token.
- #244, `live-options.ts`: a 500 instead of a 503.

Each error kind a step can see gets an explicit outcome. An unknown error takes the safe side: not retried for a `public` step, `503 unavailable` for a read that depends on a provider or another upstream.

## 7. The push runs CI's gates

The pre-push hook (`tools/git-hooks/`, set up by `pnpm install`) runs `pnpm gate` on every push of the checked-out commit and refuses the push when it fails. The gate reads the working tree, so the hook also refuses while changed or untracked files sit there; commit, stash or ignore them first. It refuses too when git cannot name the checked-out commit or report the tree. A push that does not include the checked-out commit, such as a screenshot branch, is not checked. `pnpm gate` runs what the CI `check` and `fallow` jobs run:
- Biome;
- duplication;
- the typecheck;
- the unit tests;
- licences;
- the SDK client against `openapi.json`;
- the web build, its size budgets and the no-sourcemap check;
- unused code.

Local `fallow` compares against `origin/main`, CI against the PR's base: on a stacked or `feature/*` PR the results can differ. `fallow:repo` checks the whole repo in both places, so it doesn't differ. Unused exports, the 60-line limit and the size budget each cost a CI round when only CI ran them. The hook also runs `pnpm test:db` when Docker is up and the push changes anything in `apps/server` or `packages`, a `.sql` file, `vitest.db.config.ts`, `pnpm-workspace.yaml` or `pnpm-lock.yaml`, or the hook cannot tell what the push changes. The rule goes by path and errs wide: a web-only or docs-only push skips the db tests, and the CI `db` job stays the backstop for anything the paths miss. Without Docker it says the db tests did not run; run them where Docker is, or wait for the CI `db` job before calling the change done.

## 8. A PR takes at most two review rounds

#267 took 23 commits and 15 review threads. 11 threads sat on one regex lint that was added mid-PR, and each round found a new way past it or a new false positive. Every fix was a patch to the same mechanism, so every round reopened it. A round is the reviews of one head commit: the routine review it starts plus any `reviewer` sub-agent run on it. A pre-review of a commit not yet pushed (rule 10) is not a round. The PR's first review is round one; for a new check, the review of its design is round one. A push that only fixes red CI, with no change for a finding, starts no round: findings on its routine review count toward the current round. These steps stop that:

- **Design before code.** A new check, guard or branded type starts with a design in the PR body: what it defends against, what it does not catch, and a table of cases. One review of that design comes before any code.
- **A new mechanism is a new PR.** When a finding needs a mechanism that was not in the plan, open its own PR. Don't grow the current one.
- **Reuse before you write.** Reach for types, the import-boundary check (`tools/lint/feature-imports.json` and the structure tests) or an existing lint before a new one. A text check cannot stop a deliberate bypass; don't make it the guard.
- **One push per round.** Collect a round's fixes into one push. Every push starts the routine review again.
- **Review a gated commit.** The author asks for a review only on a commit `pnpm gate:passed <sha>` accepts, and names it in the PR body. The record lives in the clone that ran the gate, so the author checks it, not a reviewer in a fresh clone. In #315, fallow and the size budget failed after the review, which cost two commits and another review pass.
- **Ready is `pnpm pr-ready <n>`.** It reads the PR at its head and names what still blocks it. Every push starts a new routine review, so a ready report from before the push no longer holds. It takes the routine's verdict only from a review by the repo owner's account that starts with ADR-0081's marker `<!-- kronaut-review-routine -->` and carries `<!-- kronaut-reviewed-sha=<full sha> -->` naming the head. GitHub files a review under the head at the moment it is posted, so that tag, not the review's commit, says what the routine read. The routine's prompt lives outside the repo and must write that tag.
- **Only P1 and P2 block.** A P3 gets a reply naming its follow-up (an issue or a line in the plan) and is resolved. It does not get a fix commit in the same PR.
- **Stop after round two.** After the second round, don't push another fix. Ask the maintainer, listing what is left: they decide, per finding, between a known limit, a redesign in its own PR, or one more round. A P1 or P2 never becomes a known limit without their answer.
- **Brief the reviewer with the threat model.** Name what is in scope and what is not. Without that, a fresh reviewer always finds another bypass.
- **Docs state the rule and link the test.** Don't list in a doc what a check catches; that list goes stale with every change to the check.
- **Know why CI is red before pushing again.** A new push on top of an unexplained red run hides the cause.

## 9. Retries and idempotency start with a table

#298–#301 found four kinds of mistake in idempotency keys, one call site per round:
- the fingerprint was built by hand and did not match the request sent;
- the key lived too long or too short (a create and an update shared one key);
- the key lived in a component that outlived its form;
- an error outcome was classified wrong (a 2xx with an unreadable body, `idempotency_key_reused`).

These steps stop that:

- **A table before code.** Work on retries or idempotency starts with a table in the spec: one row per event (lost answer, success, clear refusal, key held for another request, a later resend) and one column per write, each cell saying whether the resend replays or is a new request. The table is reviewed before any code.
- **A changed table is a new PR.** When a review finding changes the table, the change goes in its own PR, as in rule 8.
- **A keyed web write goes through `useKeyedWrite`.** `apps/web/src/base/api/keyed-write.ts` owns the key, the send, the refresh after every outcome, the toast or inline report, and `retry()` of the exact failed input; a hook passes its kind, request, route and effects. A write it can't express (a mutation `scope`, an optimistic `onMutate`, a refresh it must not wait for, the composer's save session) stays on `useWriteKey` and does those steps itself.
- **A keyed write follows its contract.** It names its kind, sends through `key.send({ path, body }, …)` (the module does this) so the fingerprint is the request, and runs `writeContract` in the test beside it. Lint and the structure tests hold this: `tools/lint/biome-web-rules.test.ts` and `tools/lint/write-contracts.test.ts`, which count `useKeyedWrite(` like `useWriteKey(`.
- **A write that only sets a state is a `set`.** It sends a new request for every press. A replay would answer that it is so, although somebody may have changed it back since. It is right only where the same request sent twice does no harm. After a lost answer it reads again 3 and 15 seconds later, because the server can finish only then, so a form beside it must keep what is typed.
- **No hand-made keys.** A web write gets its key from `useKeyedWrite`, `useWriteKey`, `useWriteKeys` (one key per target, for a hook that writes to many rows at once) or `writeKey` (outside a component). `tools/biome/noHandMadeWriteKey.grit` refuses an `idempotency.ts` import or a hand-written `Idempotency-Key` outside `apps/web/src/base/api` and the composer's save session in `composer/compose/submit`. That session keeps its own keys, because an edit after a lost create must replay the earlier create first.
- **A new API error code gets a class and words.** `apps/web/src/base/api/write-failure.ts` (class) and `base/locale/api-errors.ts` (words) keep one entry per code, and the typecheck fails without one. The key's fate (`writeOutcome`) follows from the class, so no second table can disagree with it.

## 10. Findings are prevented before review, not fixed after it

#317 (a 170-line ADR) drew 51 threads over 7 routine rounds; #319 (pr-ready) found a new defect in each of four fix rounds. Each defect was one a cheaper layer could have caught: a parser tested on invented input, failure cases first found by a reviewer, decisions settled one review at a time. Fewer review rounds only hide them; these steps stop them.

The routine's prompt lives outside the repo. Until the maintainer adds the lines this rule needs (the `kronaut-reviewed-sha` tag and the two blocks below), the routine writes only the bare marker and blocks neither case, so the author holds these steps.

- **Our own tools exchange data in a declared format, never prose.** When one tool reads what another writes (the routine's review, a hook's output), the writer emits a marker or JSON with named fields, and the reader parses only that. #319 parsed the commit out of the routine's prose and broke on its real reviews; `pnpm pr-ready` now reads only the `<!-- kronaut-reviewed-sha=<full sha> -->` tag (rule 8).
- **Data from outside the repo is tested on recorded samples.** A parser of GitHub answers, provider responses or the routine's reviews has a fixture captured from the real source (with its source and date), and its tests run on it. Invented examples pass while the real format breaks.
- **A new check, guard or mechanism lists its failure cases in the PR body before any code** (rule 8, design before code): a race with a parallel run, a fresh clone, a write that fails, a forged or malicious input, and what it does in each. Once its prompt has the line, the routine blocks such a PR without that table.
- **An ADR PR opens after its decisions are agreed.** The decisions come from a grilling session; the PR body links them, and its review covers decisions (P1: a wrong or contradicting decision; P2: a missing decision a build needs), not wording. Once its prompt has the line, the routine blocks an ADR PR without that link.
- **The author's `reviewer` runs before the routine.** Before pushing a commit for review, the author runs a fresh `reviewer` ([its brief](../../.claude/agents/reviewer.md)) on a gated commit, fixes its P1 and P2, then gates and pushes the result. The PR body names both commits: `Pre-review: <reviewed sha>; fixes in <reviewed sha>..<gated sha>`. The fix diff gets no second pre-review; the routine reviews it with the rest. The pre-review is not a round, because it reviews a commit that is not the PR's head (rule 8); a `reviewer` run on a pushed head is. A finding the routine raises that the pre-review missed is a correction to the `reviewer` brief.
