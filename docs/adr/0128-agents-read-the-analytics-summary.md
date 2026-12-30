# ADR-0128: Agents read the analytics summary

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0030](0030-frozen-mcp-tool-set.md) and [ADR-0086](0086-mcp-planning-tools.md): one more MCP tool
- **Enforced by:** `apps/server/src/actors/mcp/catalog.test.ts` (the tool names, routes and scopes) and `apps/server/src/actors/mcp/summary.db.test.ts` (the same answer as REST, with excerpts marked)

## Decision

The frozen set of MCP tools gets one more name, `get_analytics_summary`. It runs `analytics.summary` with that route's own filters, only reads, and needs `analytics:read`.

- A key sees through it what it sees on REST: a restricted key only its own channels and posts.
- Excerpts of posts come back as untrusted text with source `post`.
- What ADR-0030 and ADR-0086 never expose stays unexposed.

## Why

An agent that plans posts should know which earlier ones worked. The route is open to API keys, but MCP had no tool for it, so an agent there had to read posts one by one. A tool name is hard to take back once agents and prompts use it.

## Rejected

- **More arguments on `get_post_metrics` or `get_channel_metrics`.** Each of them answers for one post or one channel, and their names and answers are already in use.
- **A tool that only lists the best posts.** The totals and the numbers per channel are what the best posts are compared with, and the route already gives both.

## Revisit when

Agents need more than the ten best posts, or the summary regularly goes over the size limit of a tool's answer.
