# ADR-0118: People bring their own agent; Kronaut calls no language model

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Supersedes:** [ADR-0099](0099-built-in-assistant-drafts-only.md). What it amended in [ADR-0039](0039-server-side-ai-has-zero-tools.md) falls away with it.
- **Enforced by:** nothing yet

## Decision

Kronaut has no built-in assistant.

- **AI writing comes from a person's own agent,** connected by sign-in ([ADR-0088](0088-oauth-sign-in-for-mcp-clients.md)) or API key, through the MCP tools ([ADR-0072](0072-mcp-transport-and-auth.md)) or the REST API. The person pays for it with their own AI subscription or account.
- **The server calls no language model.** It holds no AI company's key, sends no workspace data to one by itself, and has no AI cost, budget or spending cap.
- **The rules for agent-written content stay** ([ADR-0100](0100-agent-content-stays-agent-content.md)): it needs a person's approval or a standing approval. Where an ADR names the built-in assistant, that part has no effect.
- **ADR-0039 stays:** if the server ever calls a model, that call gets no tools.
- **Parts kept for server-side AI have no use now:** the scope `ai:generate` ([ADR-0027](0027-frozen-scope-vocabulary.md)) and the grant kind `internal_ai` ([ADR-0013](0013-access-grants-and-grant-tokens.md), [ADR-0070](0070-api-key-management-and-rate-limits.md)) stay in the vocabulary, but nothing takes or makes them. The entitlement check of [ADR-0019](0019-entitlements-boundary.md) has no AI call to check.
- **The rule that a grant's workspace, id and kind never change stays.** It came with the assistant and protects every grant.

## Why

ADR-0099 had one model key per instance and let the operator pay. On a hosted instance with many customers that is an open-ended bill, and a cap would switch the assistant off for all of them at once. Customers can already connect an agent they pay for, which does more: it also schedules approved posts and reads results. Leaving the assistant out also means less to secure, because nothing in Kronaut reads planted text with a model.

## Rejected

- **The operator pays,** with a cap for the instance or per customer. The cost grows with every customer.
- **Each customer enters their own model key.** It costs the operator nothing, but Kronaut would have to keep more secrets and a second way to write posts with AI, for people whose own agent does the job already.

## Known limit

Someone without any AI of their own gets no writing help inside Kronaut.

## Revisit when

- customers without an agent of their own ask for writing help inside Kronaut and would pay for it.
