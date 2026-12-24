# PRD-017: Sealed audit log

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-24

## Goal

[#352](https://github.com/Fredyss/kronaut/issues/352): a changed or removed row of the audit log can be detected. The rules are in [ADR-0112](../adr/0112-how-the-audit-log-is-sealed.md), which builds on [ADR-0015](../adr/0015-insert-only-audit-log.md). Where this plan and an ADR differ, the ADR wins.

When it is done:

- every hour the new rows of each workspace get a seal, chained to the one before;
- `kronaut audit verify` checks all of them and names the first seal that doesn't match;
- emptying `ip_prefix` and `ua_hash`, dropping old months, deleting a workspace, erasing a person and restoring a backup never look like tampering.

## Scope

**In:** the migration, the hourly job, the file with the copies and its line in the two restore commands, the command, `AUD-02`, the docs.

**Out (non-goals):** a page in the app, a mail when a check fails, sealing `security_events`, proof against someone who holds the whole host and every copy, and new audit rows (the known gaps in [Security](../architecture/06-security.md#also) have their own work).

## Before the build

[PRD-012](PRD-012-export-and-erasure.md)'s slices 1 and 2 are on `main` first (#428 and #441). This plan takes from them `visitWorkspaces`, `purge_workspace_audit` and `delete_workspace`, and the way the deletion log is written to the data directory. The migration takes the next free number then.

## Terms

The [Glossary](../../GLOSSARY.md) gains **Audit seal**: a fingerprint over a group of audit log entries, chained to the one before it, that shows later whether one of them was changed or removed. Avoid: seal alone, because a stored secret is also called sealed.

In this plan:

| Word | Means |
| --- | --- |
| batch | the audit rows one seal covers |
| chain | all seals of one workspace, in order |
| copy | the line about a seal in the file outside the database |

## How it works

```text
every hour, for each workspace
  seal_audit_rows   picks the oldest rows without a seal, up to two hours ago
                    stores the hash of the batch, chained to the seal before
  copy              appends the newest seal to <data dir>/audit-seals.jsonl

kronaut audit verify
  computes every batch again, follows the chain, compares it with the copies
```

### The modules

| Module | Interface | What it hides |
| --- | --- | --- |
| `seal_audit_rows` in the database | `(p_workspace, p_limit)` → the seal it made, or nothing | which rows are ready, the locks, the hash |
| `infrastructure/jobs/audit-seals.ts` | `sealAudit(deps)` → the summary for `cron_runs` | the walk over workspaces, repeating until nothing is left, the copies |
| `actors/cli/audit/` | `verifyAudit(db, lines)` → one finding per workspace, and the command around it | the queries, the hash versions, every outcome below |

The command computes the hashes with its own query and never calls the function in the database, because whoever can change rows can also change the function. So the form exists twice, once in the migration and once in the command, and a test holds them together.

## Sealing

### What a batch is

- **Rows** of one workspace and one UTC month, ordered by `occurred_at`, then `id`, that come after the last sealed row. At most 10,000. Rows with the same `occurred_at` are never split, so a large transaction may take a batch over that number.
- **Two hours back.** `occurred_at` is when the transaction began, and the row shows only when it commits. So a row could still arrive "in the past". Two steps rule that out:
  1. `trg_audit_time` also refuses a row when its transaction began more than an hour ago (`KR005`). No code on `main` keeps a transaction with an audit row open for that long; the build checks it again.
  2. The function takes a `SHARE` lock on the parent table `audit_events` before it reads. It gets the lock only when every transaction that has written a row is over. A row written later began at most an hour before. Two hours leave room for a clock that is set back.
- **The lock** lasts until the function's transaction ends. It holds up other audit rows, but no reader and no backup. `lock_timeout` is 500 ms: if it can't have the lock, it gives up and the next run tries again. The function asks for it only when there is something to seal.

Tried on PostgreSQL 16 with a table of the same kind: 10,000 rows hash in about 70 ms, emptying the address column leaves the hash as it was, an open transaction with a row holds the lock back, and a running dump doesn't. Slice 1 repeats this on 17 with the real table.

### The hash, version 1

| Part | Is |
| --- | --- |
| Row hash | SHA-256 of the UTF-8 text of `jsonb_build_array(…)` over the columns below, in this order. `occurred_at` goes in as whole microseconds since 1970, `social_account_ids` as a list of ids, `args_summary` as it is |
| `rows_hash` | SHA-256 of the row hashes one after the other, in the order of the batch |
| `batch_hash` | SHA-256 of the text of `jsonb_build_array(1, workspace_id, month, seq, to_at, from_id, to_id, row_count, rows_hash, prev_seal_hash)`, hashes as hex, `to_at` as microseconds, null for the first seal's `prev_seal_hash` |
| `prev_seal_hash` | the `batch_hash` of the seal before, also across months |

Columns, in order: `workspace_id`, `id`, `occurred_at`, `actor_kind`, `actor_id`, `grant_kind`, `sponsor_user_id`, `on_behalf_of_user_id`, `surface`, `action`, `tool`, `resource_kind`, `resource_id`, `post_id`, `post_version`, `brand_id`, `location_id`, `account_group_id`, `social_account_ids`, `approval_request_id`, `decision`, `policy_version`, `policy_reason`, `outcome`, `error_code`, `args_summary`, `correlation_id`, `request_id`, `idempotency_key`.

- **Numbers in `args_summary`** are hashed as PostgreSQL stores them, exactly, so no rounding can change them.
- **A new column** on `audit_events` needs version 2 in the same migration. A test compares the list above plus the two left out with the table and fails on any other column. Old seals are always checked with their own version.

### Every outcome of a run

| Event | Outcome |
| --- | --- |
| No row is old enough | no seal |
| The first run on an existing instance | seals everything that is there, month by month. A change made before that can't be shown; the command names the day the sealing began |
| More than one batch is waiting | the job calls again until nothing is left, at most 100 batches for each workspace and run. The next run goes on |
| The lock doesn't come in time | that workspace counts as failed, the others go on, and the run is recorded as failed like any cron job. Nothing is lost |
| Two runs at once | an advisory lock for each workspace; the second waits up to `lock_timeout`, then finds nothing left or gives up |
| The app was down for a day or longer | the next run seals the rest, as rows don't get lost |
| Publishing is paused, or the instance is in quarantine after a restore | sealing goes on; it touches only this database |
| A workspace is closed and can still be opened again | sealed as usual |
| Its 7 days are over | nothing is sealed any more |
| A workspace is deleted while its rows are being sealed | the function locks the workspace row first, so one waits for the other. A seal never stays behind without its workspace |
| A month's partition is missing, so rows sit in the default partition | sealed as usual, since everything goes through the parent table |
| A month is dropped before all its rows had a seal | can only happen after 400 days without a run. The chain goes on with what is left |
| The file can't be written | the seal stands, the run fails with a clear log line. The next seal's copy covers it, because the chain does |

## The copy outside the database

After each seal of a run is stored, the job appends one line for each workspace that got a new one, with its newest seal: `{"v":1,"workspace":…,"month":…,"seq":…,"hash":…,"to":…,"at":…}` to `<data dir>/audit-seals.jsonl`. No name, address or content.

- **Whoever has only the database owner's login** can't touch this file. Whoever has the host can, so the guide asks the operator to copy it off the host together with the backups. It isn't part of the backup archive, whose format stays as it is.
- **Size:** about 200 bytes an hour for a busy workspace, so under 2 MB a year. It is never shortened.
- **A restore writes a line too:** `kronaut import` and `kronaut restore-complete` append `{"v":1,"restored":<time>}`. A restore loses the seals made after the backup, and this line explains the copies that then fit nothing. It comes from the command, not from the database, so a database login can't fake a restore. If the line can't be written, the command says so and prints it, for the operator to add.
- **A line cut off by a crash** is skipped and counted.

## `kronaut audit verify`

`kronaut audit verify [--workspace <id>] [--copy <file>]`, run in the `cli` container. It uses the migration login, as the backup does, because that one reads every workspace. It opens a read-only transaction with one snapshot for each workspace, so a running job can't disturb it. Without `--copy` it reads the file in the data directory. It reads the file before the database, because a copy is written only after its seal.

It ends with 0 when everything matches, 1 when something doesn't, and 2 when it couldn't check.

It goes through each chain from the oldest seal and stops at the first that doesn't match. It names the workspace, the month, the number and the time span of that batch, and what is wrong.

| What it finds | It says | Ends with |
| --- | --- | --- |
| Rows and chain match | how many seals and rows, and from when to when | 0 |
| A row was changed, or replaced | "doesn't match" with the batch | 1 |
| Fewer or more rows than the seal counted | the same, with both numbers | 1 |
| A row without a seal that lies before the newest sealed row | "added later" | 1 |
| A seal's own hash doesn't fit its content, a number is missing in a month, or a seal doesn't name the one before | "the chain is broken here" | 1 |
| A copy's hash is in no seal of its workspace, and no restore line comes after it | "a seal is missing or was made again", with the day of the copy. This is the only sign when someone removed the newest rows together with their seals, or made every seal again | 1 |
| A copy names a workspace that is gone, and the deletion log has its deletion | nothing | 0 |
| The same, but the deletion log doesn't have it and no restore line comes after the copy | "this workspace disappeared" | 1 |
| Rows of a month that ended over 400 days ago are all gone | "only the chain was checked for these months" | 0 |
| All rows are gone, but the month is younger | as for fewer rows | 1 |
| `ip_prefix` or `ua_hash` is empty | nothing | 0 |
| Copies that aren't in the chain, with a restore line after them | how many, and the day of the restore | 0 |
| Rows that have no seal yet | how many, and since when. A warning when the oldest is over a day old, because then the job isn't running | 0 |
| A workspace whose 7 days after a deletion request are over | "is being deleted, not checked" | 0 |
| No seals at all | "nothing is sealed yet" | 2 |
| No copies, or the file can't be read | the chain is checked, with a warning: someone with the database owner's login could have made all seals again or removed the newest | 0, or 2 when `--copy` named the file |
| A hash version this release doesn't know | "made by a newer release" | 2 |
| The database can't be reached | the error | 2 |

When several apply, 1 wins over 2, and 2 over 0. With `--workspace`, the rest isn't looked at, and an unknown id ends with 2 unless a copy names it.

**A restore** brings rows and seals back together, so the chain matches. New seals go on from there, and may reuse a month and number that an older copy names. That is why copies are compared by hash and not by number.

**What the operator does next** is in the guide: keep the data as it is, compare with the newest backup from before the change, and change the database passwords. Kronaut repairs nothing and never seals a batch again.

## Data

One migration:

- **`audit_seals`** gains `to_at timestamptz` (the `occurred_at` of the last row) and `rows_hash hash32`, both `NOT NULL`. The table is empty everywhere, as nothing could write to it. `from_id` and `to_id` stay as the first and last row.
- **`seal_audit_rows(p_workspace uuid, p_limit integer)`**, `SECURITY DEFINER`, pinned `search_path`, `lock_timeout` 500 ms, granted to `kronaut_app` alone. It refuses any workspace but the one of `app_workspace_id()`.
- **`trg_audit_time`** gains the limit of one hour.
- `kronaut_app` keeps reading `audit_seals` and still writes nothing in it. `kronaut_operator` and `kronaut_broker` get no right on it.

Seals stay as long as their workspace. The export leaves them out (PRD-012).

## Security

- **The app can't lie to the seals.** It says when to seal, not what. A broken-into app can stop the job, which the command shows as rows without a seal.
- **The app can hold up audit rows** by calling the function again and again, for at most the time of one batch each. It can already do worse to its own database.
- **Seals hold no personal data:** ids, counts, times and hashes. An erased person's address and IP prefix were never in them.

## Slices

An interactive session builds both, each as its own PR into `main`. There are no TASK files, because the work touches a migration, database rights and `docs/**`.

**Slice 1: sealing.** Migration, job, copies, glossary. Done when:

1. Every row under [Every outcome of a run](#every-outcome-of-a-run) behaves as written.
2. A transaction that wrote a row and is still open keeps the function from sealing past it. One that began over an hour ago can't write a row.
3. As `kronaut_app`, writing `audit_seals` fails, and so does sealing another workspace.
4. The hash of a fixed set of rows is the same as the one written in the test.
5. The time the lock is held for 10,000 rows is measured and stands in the PR.

**Slice 2: the command.** `kronaut audit verify`, the guide, `AUD-02`. Done when:

1. Every row under [`kronaut audit verify`](#kronaut-audit-verify) behaves as written, with the changes made as the database owner.
2. `AUD-02` covers a changed row, a removed row, an added row, `ip_prefix` and `ua_hash` emptied by `maintain_audit_partitions`, and a month it dropped.
3. Rewriting a row and every seal after it passes without the file and fails with it.
4. The function and the command give the same hashes for random rows, with every column filled and with every optional one empty.
5. A backup, two restores of it and a further seal each end with 0.

**Docs:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Operations](../architecture/11-operations.md) with the job, the file and how long seals stay, [Security tests](../reference/security-tests.md) without the "waits" note, the [Roadmap](../architecture/09-roadmap.md) and the [Self-hosting guide](../guides/self-hosting.md). The command's texts are in English, Slovak and Czech.

## Decisions

| Decision | Reason |
| --- | --- |
| Every hour, not every day | It shortens the time in which a change leaves no trace. A quiet workspace gets no seal |
| A batch ends at a time, not at an id | Ids are made in another order than transactions begin, so a range of ids could take in a row later |
| A separate `rows_hash` | The chain can be checked after the rows are gone |
| The copy goes to a file, not to the log | Container logs don't outlive an upgrade |
| A restore is noted in the file, not read from the database | `restore_epoch` comes back with the backup, so two restores of one backup would look alike, and a database login could raise it |
| Checking is a command, not a job | A job would run with what the app may do, and report to whoever may have broken in |

## Open questions

None that stop the build.
