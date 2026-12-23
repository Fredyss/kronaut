# ADR-0110: Index builds wait for open transactions

- **Status:** Proposed
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0024](0024-expand-deploy-contract-migrations.md): its `lock_timeout=3s` no longer covers a migration that runs `CONCURRENTLY`.
- **Enforced by:** `packages/db/src/migrate-waits.db.test.ts` (waits for an older transaction, replaces only its own leftover, keeps the limit afterwards) and `migrate.db.test.ts` (other steps give up after 3 s)

## Decision

A migration that builds or drops an index with `CONCURRENTLY` waits without a time limit until the transactions that were open before it have ended. Every other migration keeps its limit: 3 s, unless the migration sets its own.

An index migration that was cut short repairs itself: the next run removes what is left of that index and builds it again. Nobody edits the schema by hand. It removes only an invalid index or one that this same migration began to build, never a finished index that came from elsewhere.

## Why

The 3 s limit is there so that a migration waiting for a lock doesn't hold up the app's own reads and writes. A concurrent index build doesn't hold those up while it waits, so the limit protects nothing there. It only made every upgrade fail that ran into a backup, and left an invalid index that blocked the next run as well.

The price is downtime on a self-hosted stack: its app starts only after `migrate` has finished, so an upgrade during a backup keeps the app down until the backup ends. The guide says so.

## Rejected

- **Keep 3 s and only repair the leftover:** an upgrade would still fail for as long as a backup runs, after doing the whole build each time.
- **A longer limit:** any number is a guess about how long a backup takes, and too short a guess fails late instead of early.

## Revisit when

An upgrade hangs on a transaction that never ends, so that the log line naming the wait isn't enough.
