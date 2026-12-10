# ADR-0089: A workspace-wide read must apply its scope

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Enforced by:** the type of the route context's authorization calls, the request settle check (a 500 that fails the request, so the handler's own body is never sent, and rolls back its open transaction), and a test that lists the entry-gate files

## Decision

A handler gets a read decision on a whole workspace only as a read scope it must use: filter by it, refuse when it is scoped, or pass it on as an entry gate. A read scope that is never used fails the request. The handler's own authorization call takes a read action only with a resource that names a post or at least one unit, so it can't return a scope to drop. An entry gate is allowed only in the files a test lists. `authorize()` itself does not change (ADR-0029, ADR-0014).

This rules out a handler that authorizes a workspace-wide read and never applies the scope, and the lint plus list of exceptions that tried to find one by reading the source. Applying a scope to every query a handler returns stays a matter of tests and review.

## Why

A dropped scope shows a restricted principal data outside its scope, and nothing fails: the request still succeeds. A source-reading lint missed whole shapes of code (a concise arrow body, a computed property, a `return`) and every new shape needed a lint change or review.

## Rejected

- Keep the lint: it can't see every way to drop a value, and its exception list mixes entry gates with calls it can't prove are narrowed by a helper.
- Make every data reader take the scope: it touches each query, and a reader that needs no scope (media, which a scoped principal can't see at all) would take one only to ignore it.

## Revisit when

TypeScript can mark a return value as one that must be used, or a read scope needs a fourth way to be used.
