# Process glossary

The words for how Kronaut gets built. The product's own words are in the [Glossary](../../GLOSSARY.md). This page only defines; the rules live in the docs each entry links to.

## Work

**Goal issue:** a GitHub issue with the label `goal`, opened by the maintainer, that states an outcome and not the tasks for it ([ADR-0083](../adr/0083-goal-driven-planning.md)).

**Task:** one unit of build work, written as a committed file in `docs/specs/tasks/` and built as one pull request ([Specs](../specs/README.md)).

**Task state:** how far a task has come, read from git and GitHub and never kept in a separate field:
- **Specified:** its task file is on `main` and no branch builds it yet.
- **Building:** a branch or an open pull request holds its work.
- **Paused:** its pull request is open, and work on it has stopped until the maintainer answers.
- **Merged:** its pull request is in the feature branch, and the feature branch isn't on `main` yet.
- **Shipped:** its work is on `main`.

**Build loop:** the factory's repeated cycle on one task: write the tests, write the code, run the checks, review. The number of repeats is capped by `limits` in [`.factory/config.yaml`](../../.factory/config.yaml).

**Exit criterion:** a measurable condition that a phase or an outcome must meet before it counts as done ([Roadmap](../architecture/09-roadmap.md), [Goal](../GOAL.md)).

## Decisions and paths

**One-way door:** a decision that is hard to undo once made, so it belongs to the maintainer ([ADR-0083](../adr/0083-goal-driven-planning.md)). Its opposite is a two-way door.

**One-way path:** a file or folder that `.github/CODEOWNERS` gives to the maintainer. ADR-0071 calls it a one-way-door path ([ADR-0071](../adr/0071-deterministic-merge-gate-for-agent-work.md)).

**Protected path:** a file or folder that a factory build agent can't change, apart from the dependency entries a task is allowed to change ([Specs](../specs/README.md)), listed under `protected_paths` in [`.factory/config.yaml`](../../.factory/config.yaml).

**High-risk path:** a file or folder where a mistake costs the most, listed under `risk.high_paths` in [`.factory/config.yaml`](../../.factory/config.yaml). A task that touches one gets a stronger model and more repeats of the build loop.

## Checks and review

**Check:** an automated test of a commit that passes or fails with no one's judgment, such as a lint rule, a unit test or a CI job.

**Merge gate:** the set of conditions a pull request must meet before it can merge ([ADR-0071](../adr/0071-deterministic-merge-gate-for-agent-work.md)). A check can be one of them.

**Code reviewer:** a fresh session that reads a change without its author's reasoning and reports findings ([ADR-0081](../adr/0081-fresh-session-review-and-public-route-snapshot.md)). Never the bare word, which in the product means the person a review link was sent to.

**Review round:** all the reviews of one head commit of a pull request, or the review of a new check's design. Reviews after a push that only fixes a red CI run belong to the round before it ([Fixing review findings, rule 8](../guides/fixing-review-findings.md#8-a-pr-takes-at-most-two-review-rounds)).

**Finding:** one problem a code reviewer reports, with a severity:
- **P1:** a serious fault, such as a security hole, lost data, a wrong post going out or a wrong decision in an ADR.
- **P2:** a real fault that has to be fixed before the merge.
- **P3:** a small fault that a follow-up can take.

**Escaped finding:** a finding that an earlier check or review should have caught and a later one did.

**Correction:** a change to a check, a rule or the code reviewer's brief, made so that an escaped finding is caught next time ([rule 10](../guides/fixing-review-findings.md#10-findings-are-prevented-before-review-not-fixed-after-it)).
