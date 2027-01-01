# Kronaut architecture

Kronaut is a self-hostable social media scheduler: plan, approve and publish posts to many networks from one calendar, with agents as first-class but approval-gated authors.

**Shape: TypeScript end-to-end on Node 24, one process with roles, Postgres as the only stateful service.**

| Target | Budget |
|---|---|
| Containers | 6 (app, broker, media, postgres, cloudflared, backup) |
| Idle RAM | < 510 MB total, measured without `cloudflared` |
| Cold start | < 5 s |
| Prod transitive deps | < 200 (CI-gated) |
| Env vars | < 25, validated at boot |
| Initial JS (gz) | ≤ 150 KB (CI-gated) |

Go was seriously considered. It saves ~50–70 MB RSS, less than Postgres itself uses, at the cost of two languages and losing the **shared provider manifest** that keeps previews identical to what actually gets published (the #1 product risk). Bun was rejected: the SSRF egress design needs undici's `Agent{connect.lookup}` dispatcher.

## Sources of truth

The same order as in [`CLAUDE.md`](../../CLAUDE.md), highest first:

1. [ADRs](../adr/README.md): one-way decisions. Never edit an accepted ADR; add a new one that supersedes it.
2. [`packages/db/schema/v1.sql`](../../packages/db/schema/v1.sql) plus [`packages/db/migrations/`](../../packages/db/migrations/) in order: the normative schema. `v1.sql` is the frozen, checksummed baseline (migration 1); never edit it, add a migration instead.
3. This spec, one chapter per concern.
4. [Reference](../reference/): provider facts and the security and reliability test catalogues.
5. [Specs](../specs/README.md): open PRDs and their factory tasks, deleted once merged. They work inside 1–3, never against them.

Domain terms are defined in the [Glossary](../../GLOSSARY.md), and the words for how the project is built in the [Process glossary](../process/GLOSSARY.md); use them as written.

## Chapters

1. [Stack](01-stack.md)
2. [Repo layout](02-repo-layout.md)
3. [Provider contract](03-provider-contract.md)
4. [Data model](04-data-model.md)
5. [Publishing pipeline](05-publishing-pipeline.md)
6. [Security](06-security.md)
7. [Media](07-media.md)
8. [Frontend](08-frontend.md)
9. [Roadmap](09-roadmap.md)
10. [Scope and risks](10-scope-and-risks.md)
11. [Operations](11-operations.md)
12. [Licensing](12-licensing.md)
13. [Code structure](13-code-structure.md)
14. [Scheduling flow](14-scheduling-flow.md)
15. [Web structure](15-web-structure.md)

## Reference

- [Provider facts](../reference/provider-facts.md)
- [Security acceptance tests](../reference/security-tests.md)
- [Reliability test matrix](../reference/reliability-tests.md)
- [Shortener facts](../reference/shortener-facts.md)

## Guides and specs

- [Self-hosting guide](../guides/self-hosting.md)
- [Connect an agent](../guides/connect-an-agent.md): from a running server to a post an agent wrote and a person approved.
- [Claude Code dev container](../guides/claude-devcontainer.md)
- [TypeScript rules](../guides/typescript.md): how to write TypeScript here, with good and bad examples.
- [Fixing review findings](../guides/fixing-review-findings.md): the checks before every push, from the findings that kept coming back.
- [Specs](../specs/README.md): PRDs, factory tasks and how to write them.
- **AI factory:** [`.factory/config.yaml`](../../.factory/config.yaml) tells the factory which docs bind it, which paths are shared and which it may never change. Merges of agent work follow [ADR-0071](../adr/0071-deterministic-merge-gate-for-agent-work.md) and, for `main`, [ADR-0102](../adr/0102-what-claude-may-merge-into-main.md), which is proposed and not in effect: the maintainer still merges every PR into `main`.

> **Clean-room rule.** Kronaut is built only from these documents and official platform API documentation. Never read, copy or adapt source code, translations or assets from any third-party social media scheduler. All UI strings, including Slovak and Czech, are written fresh.
