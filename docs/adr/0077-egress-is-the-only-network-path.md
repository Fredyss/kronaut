# ADR-0077: Egress is the only server-side network path

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Spec:** [Stack](../architecture/01-stack.md), [Repo layout](../architecture/02-repo-layout.md), [Provider contract](../architecture/03-provider-contract.md), [Security](../architecture/06-security.md), [Media](../architecture/07-media.md)

## Context

The egress rule is already built and checked, but no ADR records it. It is spread over the stack, repo layout, provider contract, security and media chapters, plus `biome.json`. A build agent that reads only the ADRs could add a direct `fetch` or a new HTTP client and reopen SSRF. This ADR records what exists; it changes no code.

## Decision

**All server-side HTTP and mail go through `packages/egress`. Nothing else opens an outbound connection.**

- **One path:**
  - Only `packages/egress` may import `undici` or `nodemailer`, and only it (and `packages/sdk` in the browser) may call `fetch`.
  - Checked by Biome: `noRestrictedImports` and `noRestrictedGlobals` in [`biome.json`](../../biome.json), and the grit rule [`tools/biome/noGlobalFetch.grit`](../../tools/biome/noGlobalFetch.grit). [`tools/lint/biome-rules.test.ts`](../../tools/lint/biome-rules.test.ts) tests the rules.
  - At boot, egress installs its guarded agent as the global dispatcher ([`packages/egress/src/global.ts`](../../packages/egress/src/global.ts)), so a stray `fetch` still goes through the guard.
- **Address guard** ([`guarded-agent.ts`](../../packages/egress/src/guarded-agent.ts), [`lookup.ts`](../../packages/egress/src/lookup.ts), [`address.ts`](../../packages/egress/src/address.ts)):
  - Every resolved A and AAAA record must be a public address, and the connection is pinned to a checked address.
  - IP literals are range-checked at connect time, since `net.connect` skips `lookup` for them.
  - Policy ([`policy.ts`](../../packages/egress/src/policy.ts)): `https` only, port 443 unless the policy allows more, no credentials in the URL, no IP-literal hosts, and a host allowlist or `any`.
  - Redirects are re-checked hop by hop; responses are capped in size and time.
- **Provider default:** each provider's client gets `PROVIDER_EGRESS` from [`apps/server/src/base/providers/providers.ts`](../../apps/server/src/base/providers/providers.ts): 30 s, 16 MB, 3 redirects.
- **Per-request timeout:** `request()` takes an optional `timeoutMs` for one slow call.
  - Egress clamps it to `[policy timeout, 10 min]` ([`request-timeout.ts`](../../packages/egress/src/request-timeout.ts), `MAX_REQUEST_TIMEOUT_MS = 600_000`).
  - It never shortens the policy timeout: a smaller or missing value means the policy value.
  - First user: Telegram media uploads ([`packages/providers/src/telegram/api.ts`](../../packages/providers/src/telegram/api.ts)).
- **Media downloads:** an import from a link downloads through egress from any public host, port 443, 5 redirects, 300 MB and 10 minutes in all, and reads the type from the bytes ([Media](../architecture/07-media.md)).

## Options considered

- **Chosen:** the decision above.
- Rejected: each module brings its own HTTP client. Every client would need its own SSRF guard, and one missed guard is enough.
- Rejected: a raised default deadline for every provider call. A hung request would hold a publish lease far longer; only a known slow call gets more time.

## Consequences

- A new network need (a provider, a shortener, a webhook target, mail) is a new egress policy, never a new client.
- `packages/egress/**` is a one-way-door path ([ADR-0071](0071-deterministic-merge-gate-for-agent-work.md)).
- Revisit when: SaaS splits egress into a separate fetcher container ([Stack](../architecture/01-stack.md)), or a provider needs a call longer than 10 minutes.
