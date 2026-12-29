# ADR-0119: Refused API keys are limited per client address

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0070](0070-api-key-management-and-rate-limits.md) ("A request whose credentials fail is not counted" no longer holds for API keys and agents' access tokens)
- **Supersedes:** [ADR-0118](0118-refused-api-keys-are-limited-per-address.md), only to give the same decision its own number; [another ADR-0118](0118-people-bring-their-own-agent.md) was merged at the same time
- **Enforced by:** `RL-04 refused_keys_per_address` in the [security tests](../reference/security-tests.md).

## Decision

Kronaut counts, per client address, the requests whose API key or agent access token it refuses. At 600 a minute it stops looking keys up for that address and answers `429 rate_limited` with `Retry-After` until the budget refills, which it does steadily at 10 a second.

| Request | Counted | While the address is over its limit |
|---|---|---|
| Unknown, expired or revoked key, an access token used outside MCP, or an `Authorization` header that is no key | yes | 429 |
| Good key | no | 429 too |
| Key in a restore pause (ADR-0111) | no | 429 |
| Lookup that failed on our side | no | 429 |
| No `Authorization` header | no | as before |
| Signed-in session or reviewer, also with a bad key beside it | the bad key only | as before |
| No client address known (ADR-0070) | no | as before |

- **One budget per address** covers REST and MCP. The address is found and grouped as in ADR-0070.
- **Every lookup in flight holds a place,** a good key's too, until it is answered. So parallel guesses can't outrun the limit, and more than 600 lookups at once from one address are turned away.
- **The count lives in the memory of the app process,** not in `rate_buckets`, and holds at most 10,000 addresses. A restart forgets it, and each replica counts for itself.

## Why

Customers connect their own agents, so the MCP address has to answer requests that no other gate has checked. ADR-0070 left failed credentials uncounted because a key can't be guessed. That still holds; this limit bounds the work a wrong key costs, not the chance of guessing one.

## Rejected

- **Let good keys through while the address is over its limit.** Telling a good key from a bad one is the lookup the limit is there to save.
- **Count in `rate_buckets`.** Reading the count would cost as much as the lookup it replaces.
- **30 a minute, like the other public routes.** A chat app calls for all its users from a few addresses, and each user's access token expires every hour. 600 is what ADR-0088 gives the token route for the same reason.
- **Limit by key id.** The sender picks the key id, so every guess could name a new one.

## Consequences

- Agents that call from the same address, such as a chat app's cloud, share its budget, so one customer's refused keys can hold up another's agent for a while. A 429 says nothing about the key, so an agent has no reason to drop its sign-in. ADR-0088 accepts the same for the token route.
- An attack from very many addresses isn't stopped here. That is the job of the network in front of the app.

## Revisit when

A customer's agent is held up by someone else's wrong keys, or the app runs as many replicas.
