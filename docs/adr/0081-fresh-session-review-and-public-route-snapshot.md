# ADR-0081: Fresh-session review and the public-route snapshot

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Code & process
- **Spec:** [Security](../architecture/06-security.md), [`CLAUDE.md`](../../CLAUDE.md)

## Context

Two rules that guard every PR exist in `CLAUDE.md` and in a test, but in no ADR: every PR is reviewed in a fresh session, and every public route is in a committed snapshot. A factory that reads ADRs as its hard constraints wouldn't see them. This ADR records both as they are; it changes no code. The merge gate built on the review belongs to [ADR-0071](0071-deterministic-merge-gate-for-agent-work.md).

## Decision

**Every PR gets a review in a fresh session before it counts as ready for merge, and the set of public routes is a committed snapshot that a test compares exactly.**

- **Fresh-session review** ([`CLAUDE.md`](../../CLAUDE.md), "Code style"):
  - The reviewer is a new session with no context from the session that wrote the change, so it reads the diff, not the author's reasoning.
  - A PR counts as ready for merge only after that review, with its findings fixed.
  - Today the review routine runs outside the repo. It posts a `COMMENT` review whose body starts with the marker `<!-- kronaut-review-routine -->`, so runs on one PR can find each other and don't repeat.
  - A review is advice; it never approves. The `kronaut/review` status, the reviewer identity and auto-merge are [ADR-0071](0071-deterministic-merge-gate-for-agent-work.md)'s, and not built yet.
- **Public-route snapshot:**
  - A route is public only through `defineRoute({auth: 'public', …})`. Every other route is denied without credentials ([Security](../architecture/06-security.md)).
  - [`apps/server/src/base/http/public-routes.json`](../../apps/server/src/base/http/public-routes.json) lists every public route as `METHOD /path`.
  - [`public-routes.test.ts`](../../apps/server/src/base/http/public-routes.test.ts) fails unless the registry's public routes equal the snapshot exactly, and checks that every other route answers 401 without credentials.
  - So a new public route, or one that turns public by mistake, shows as a diff in the snapshot. The spec of the change names it (`registry_entries`, [Specs](../specs/README.md)).

## Options considered

- **Chosen:** the decision above.
- Rejected: the writing session reviews its own work. It shares the author's blind spots.
- Rejected: an allowlist kept in code next to the routes. A diff to a separate file is easier to notice in review than one changed `auth` value.

## Consequences

- No PR is ready for merge without a fresh-session review, whoever wrote it.
- The snapshot is a registry file: it's in `shared_paths` and must stay writable by the task that adds the route, so it's never a factory `protected_paths` entry. ADR-0071 still lists it as a one-way-door path for its code-owner rule.
- Revisit when: the ADR-0071 reviewer App and `kronaut/review` status exist, or a route needs a kind of auth other than the four `defineRoute` kinds.
