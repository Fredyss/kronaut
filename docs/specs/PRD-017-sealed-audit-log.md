# PRD-017: Sealed audit log

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-24

## Goal

[#352](https://github.com/Fredyss/kronaut/issues/352): a changed or removed row of the audit log can be detected. The rules are in [ADR-0112](../adr/0112-how-the-audit-log-is-sealed.md), which builds on [ADR-0015](../adr/0015-insert-only-audit-log.md). Where this plan and an ADR differ, the ADR wins.

When it is done:

- every hour the new rows of each workspace get a seal, chained to the one before;
- `kronaut audit verify` checks all of them and names each batch that doesn't match;
- emptying `ip_prefix` and `ua_hash`, dropping old months, deleting a workspace, erasing a person and restoring a backup never look like tampering. There are two exceptions, and the command names both: a workspace opened again after a restore brought it back half deleted, whose rows really are missing, and an old server that kept running after its data was imported elsewhere.

## Scope

**In:** the migration, the hourly job, the files with the copies, their lines from the two restore commands, `kronaut audit verify`, `AUD-02`, the docs.

**Out (non-goals):** a page in the app, a mail when a check fails, sealing `security_events`, proof against someone who holds the whole host and every copy, and new audit rows (the known gaps in [Security](../architecture/06-security.md#also) have their own work).

## Before the build

[PRD-012](PRD-012-export-and-erasure.md)'s slices 1 and 2 are on `main` first (#428 and #441). This plan takes from them `visitWorkspaces`, `purge_workspace_audit`, `delete_workspace`, and the deletion log with its way of appending lines and copying them beside the backups. The migration takes the next free number then.

## Terms

The [Glossary](../../GLOSSARY.md) gains **Audit seal**: a fingerprint over a group of audit log entries, chained to the one before it, that shows later whether one of them was changed or removed. Avoid: seal alone, because a stored secret is also called sealed.

In this plan:

| Word | Means |
| --- | --- |
| batch | the audit rows one seal covers |
| chain | all seals of one workspace, in order |
| copy | a line about a seal in a file outside the database |

## How it works

```text
every hour, for each workspace
  seal_audit_rows   picks the oldest rows without a seal, up to two hours ago
                    stores the hash of the batch, chained to the seal before
  copy              appends each newest seal to <data dir>/audit-seals.jsonl;
                    the backup keeps a second file beside the archives

kronaut audit verify
  computes every batch again, follows the chain, compares it with the copies
```

### The modules

| Module | Interface | What it hides |
| --- | --- | --- |
| `seal_audit_rows` in the database | `(p_workspace, p_limit)` → the seal it made, or nothing | which rows are ready, the locks, the hash |
| `infrastructure/jobs/audit-seals.ts` | `sealAudit(deps)` → the summary for `cron_runs` | the walk over workspaces, repeating until nothing is left, the copies |
| `actors/cli/audit/` | `verifyAudit(db, files)` → one finding per workspace, and the command around it | the queries, the hash versions, every outcome below |

The command computes the hashes with its own query and never calls the function in the database, because whoever can change rows can also change the function. It sets `search_path` to `pg_catalog` for its session and names the schema of each table, so a function of the same name can't take the place of `sha256` either. Before it reads, it looks in the system catalog whether `audit_events`, its partitions, `audit_seals` and `workspaces` are the tables that the migrations and `maintain_audit_partitions` made, with no other rule, row policy, trigger or parent. So the form exists twice, once in the migration and once in the command, and a test holds them together.

## Sealing

### What a batch is

- **Rows** of one workspace and one UTC month, ordered by `occurred_at`, then `id`, that come after the last sealed row. At most 10,000. Rows with the same `occurred_at` are never split, so a large transaction may take a batch over that number. A batch's **range** is its month from the seal before up to its own `to_at` and `to_id`; the command reads the rows by that range.
- **Two hours back.** `occurred_at` is when the transaction began, and the row shows only when it commits. So a row could still arrive "in the past". Two steps rule that out:
  1. `trg_audit_time` also refuses a row when its transaction began more than an hour ago (`KR005`), measured with `clock_timestamp()`. No code on `main` keeps a transaction with an audit row open for that long; the build checks it again.
  2. The function takes a `SHARE` lock on the parent table (`LOCK TABLE ONLY audit_events`) before it reads. Writing a row always goes through the parent, and without `ONLY` a running `VACUUM` on a month would hold it up. It gets the lock only when every transaction that has written a row is over. A row written later began at most an hour before. Two hours leave room for a clock that is set back a little.
- **The lock** lasts until the function's transaction ends. It holds up other audit rows, but no reader and no backup. `lock_timeout` is 500 ms: if it can't have the lock, it gives up and the next run tries again. The function asks for it only when there is something to seal.
- **The function** is `VOLATILE` and refuses to run under any isolation level but `READ COMMITTED`, because an older snapshot would miss a row committed just before the lock. It takes the workspace row `FOR KEY SHARE` first: that keeps a deletion out and doesn't get in the way of a transaction that only points to the workspace. `p_limit` must be from 1 to 10,000; anything else, null too, is refused.

Tried on PostgreSQL 16 with a table of the same kind: 10,000 rows hash in about 70 ms, emptying the address column leaves the hash as it was, an open transaction with a row holds the lock back, and a running dump doesn't. Slice 1 repeats this on 17 with the real table.

### The hash, version 1

| Part | Is |
| --- | --- |
| Row hash | SHA-256 of the UTF-8 text of `jsonb_build_array(…)` over the columns below, in this order. `occurred_at` goes in as whole microseconds since 1970, `social_account_ids` as a list of ids, `args_summary` as it is |
| `rows_hash` | SHA-256 of the row hashes one after the other, in the order of the batch |
| `batch_hash` | SHA-256 of the text of `jsonb_build_array(1, workspace_id, month, seq, to_at, from_id, to_id, row_count, sealed_at, rows_hash, prev_seal_hash)`, hashes as hex, `to_at` and `sealed_at` as microseconds, null for the first seal's `prev_seal_hash` |
| `prev_seal_hash` | the `batch_hash` of the seal before, also across months |

Columns, in order: `workspace_id`, `id`, `occurred_at`, `actor_kind`, `actor_id`, `grant_kind`, `sponsor_user_id`, `on_behalf_of_user_id`, `surface`, `action`, `tool`, `resource_kind`, `resource_id`, `post_id`, `post_version`, `brand_id`, `location_id`, `account_group_id`, `social_account_ids`, `approval_request_id`, `decision`, `policy_version`, `policy_reason`, `outcome`, `error_code`, `args_summary`, `correlation_id`, `request_id`, `idempotency_key`.

- **Numbers in `args_summary`** are hashed as PostgreSQL stores them, exactly, so no rounding can change them.
- **A new column** on `audit_events` needs version 2 in the same migration. A test compares the list above plus the two left out with the table and fails on any other column. Old seals are always checked with their own version.

### Every outcome of a run

| Event | Outcome |
| --- | --- |
| No row is old enough | no seal |
| The first run on an existing instance | seals everything that is there, month by month. A change made before that can't be shown; the command names the day the sealing began, from the first seal's `sealed_at` |
| The server's clock was ahead and is set back by more than an hour | the newest seal's `to_at` is then less than two hours old, or in the future. The run fails for that workspace with a log line that names the clock, and seals nothing until the clock has caught up; then it goes on by itself. Rows written in between fall into a range that is already sealed, and the command shows that |
| More than one batch is waiting | the job calls again until nothing is left, at most 100 batches for each workspace and run. The next run goes on |
| The lock on the table doesn't come in time | the walk ends there, because the next workspace would wait for the same transaction and hold up everyone's audit rows again. The copies are still written, the run is recorded as failed, and the next one goes on. Nothing is lost. The function has its own error code for this lock, and the walk takes workspaces without a seal first, then those with the oldest newest seal, so none is left out for long |
| The lock on one workspace doesn't come in time | that workspace counts as failed and the others go on; the run is recorded as failed |
| Two runs at once | an advisory lock for each workspace; the second waits up to `lock_timeout`, then finds nothing left or gives up |
| The app was down for a day or longer | the next run seals the rest, as rows don't get lost |
| Publishing is paused, or the instance is in quarantine after a restore | sealing goes on; it touches only this database |
| A workspace is closed and can still be opened again | sealed as usual |
| Its 7 days are over | nothing is sealed any more |
| A workspace is deleted while its rows are being sealed | the function locks the workspace row first, so one waits for the other. A seal never stays behind without its workspace |
| A month's partition is missing, so rows sit in the default partition | sealed as usual, since everything goes through the parent table |
| A month is dropped before all its rows had a seal | can only happen after 400 days without a run. The chain goes on with what is left |
| The file can't be written, or the process dies between the seal and the copy | the seal stands. The run fails with a clear log line if it can, and the next run writes what is missing |
| A restore isn't noted yet, because the command was cut off | the run notes it before it makes any seal. If it can't, it makes none and fails |

## The copy outside the database

Each run appends a line for every seal it made to `<data dir>/audit-seals.jsonl`. It also compares every workspace's newest seal with the last line about it, and appends that seal when the line is about another one. So a line that couldn't be written, or a file that was lost, is made up for by the next run, also for a workspace where nothing happens any more. It appends in one write and ends a cut-off last line first, with the same helper as the deletion log.

| Line | Holds |
| --- | --- |
| Copy | `{"v":1,"workspace":…,"month":…,"seq":…,"hashV":…,"hash":…,"sealedAt":…,"at":…}`; `sealedAt` is the seal's `sealed_at`, `at` is when the line was written |
| Restore begins | `{"v":1,"restoring":<id>,"at":…,"taken":…}`; `taken` is when the backup was made |
| Restore failed | `{"v":1,"failed":<id>,"at":…}`, when the database was left as it was |
| Restore noted | `{"v":1,"restored":<id>,"at":…}`, in one write with a copy line for each workspace that has seals, which also carries `"restored":<id>` |

- **Beside the backups:** each backup run first adds the new lines to `audit-seals.jsonl` in the backup directory and never removes any there. It looks for that file's last line in the data directory's file and appends what comes after it, or everything when it isn't there. A line that is there twice counts once. The backup archive itself stays as it is.
- **Whoever has only the database owner's login** can't touch either file. Whoever has the host can, so the guide asks the operator to copy the backup directory off the host.
- **A restore writes its lines itself.** A restore loses the seals made after the backup, and the lines show exactly which. They come from the command, so a database login can't fake a restore.
  1. `kronaut import` and `kronaut restore-complete` write "restore begins" after every check that can still refuse, and directly before they change anything. `import` takes `taken` from the archive's `created_at`, which is set before the dump starts. `restore-complete` has no archive, so it gets the new required option `--taken <time>` for the time of the snapshot; if it isn't known exactly, the operator gives the earliest it can be. Both times need an offset and may not be later than now, or the command refuses. When an archive comes from a server whose clock was ahead, `import` takes `--taken` too. If the line can't be written, they end with an error and nothing has changed.
  2. They note the newest seal of each workspace right after the database is there, `import` before it copies the media.
  3. If a command is cut off before step 2, or the writing fails, the hourly job does step 2 before it makes its first seal. The state is still the same then.
  4. A command that fails and leaves the database as it was writes "restore failed". Such a restore is never noted and explains nothing. If it can't tell, it writes nothing and says so, and the next run of the job notes the restore as in step 3. After a failed `restore-complete` the snapshot is in place all the same, so its message says to run it again with the same `--taken`.
- **An older backup** may come from before the migration. The lines need only columns that `audit_seals` always had, so step 2 works there too and finds no seals.
- **Rights:** reading the seals of every workspace takes the migration login, which the `cli` container has. `kronaut_operator` gets no right on them.
- **Size:** about 250 bytes an hour for a busy workspace, so about 2 MB a year. It is never shortened, so the job, the backup and the command read it line by line and never hold a whole file in memory. That is why the backup can't use the deletion log's `copyNewLines`.

## `kronaut audit verify`

`kronaut audit verify [--workspace <id>] [--copies <dir>]…`, run in the `cli` container. It uses the migration login, as the backup does, because that one reads every workspace. It opens a read-only transaction with one snapshot for each workspace, so a running job can't disturb it. It reads `audit-seals.jsonl` and `deletions.jsonl` in the data directory and **adds** those in each directory named with `--copies`. The guide's command names `/backup`, where the backup directory is in that container, and says how to name a copy from another host. The lines of all files count together, each once. The copies are read before the database, because a copy is written only after its seal. The deletion log is read after it, because its line is written before the deletion.

It ends with 0 when everything matches, 1 when something doesn't, and 2 when it couldn't check. Every other error of the command, such as a missing setting or a crash, is 2 as well, although the other commands end with 1 there.

It goes through each chain from the oldest seal to the newest and doesn't stop at a batch that doesn't match, because the chain can be followed without the rows. For each such batch it names the workspace, the month, the number and the time span, and what is wrong. It always says since when there are copies.

| What it finds | It says | Ends with |
| --- | --- | --- |
| Rows and chain match | how many seals and rows, and from when to when | 0 |
| A row was changed, or replaced | "doesn't match" with the batch | 1 |
| Fewer rows in the range than the seal counted | the same, with both numbers | 1 |
| More rows in the range than the seal counted | the same, and "added later, or the server's clock was set back that day" | 1 |
| Rows before the newest sealed row that are in no batch's range, at the end of a month or in a month without a seal | the same words, with their number | 1 |
| A batch holds rows that were over a day old when they were sealed, except those from before the sealing began | "sealed late: the job wasn't running then, or someone added old rows", with the time span | 0, with a warning |
| The same, but the batch follows the seal that a restore noted, directly or after others of this kind, and all its rows are from before that restore | "sealed after the restore of" that day | 0 |
| A seal's own hash doesn't fit its content, a number is missing in a month, or a seal doesn't name the one before | "the chain is broken here" | 1 |
| A copy's hash is in no seal of its workspace, and no restore explains it | "a seal is missing or was made again", with the day of the copy. This is the only sign when someone removed the newest rows together with their seals, or made every seal again | 1 |
| The same, but the copy is only in a directory named with `--copies` and was written after the last restore began | the same, and "or the old server was still running after the move". The guide says to stop the old app before the import | 1 |
| Rows of a month that ended over 400 days ago are all gone | "only the chain was checked for these months" | 0 |
| All rows are gone, but the month is younger | as for fewer rows, unless the deletion of the workspace has begun (below) | 1 |
| `ip_prefix` or `ua_hash` is empty | nothing | 0 |
| Copies that aren't in the chain, and a restore explains them | how many, and the day of the restore | 0 |
| Rows after the newest sealed row, or in a workspace without seals | how many, and since when. A warning when the oldest is over a day old, because then the job isn't running | 0 |
| No workspace has a seal | "nothing is sealed yet" | 2 |
| One workspace has no seal, all its rows are under a day old or it has none, and no copy names it | "nothing is sealed yet" for this one | 0 |
| No copies, or a file can't be read | the chain is checked, with a warning: someone with the database owner's login could have made all seals again or removed the newest | 0, or 2 when it is missing in a directory named with `--copies` |
| The first copy of a workspace was written over a day after its first seal, or by a restore | "copies go back only to" that day, with a warning: they can't show what was made again before it. So after an import on a new server, or after the file was lost, the old copies are needed too | 0 |
| A restore isn't noted yet | it counts as noted with the seals that are there now, with a warning to let the job run once | 0 |
| A seal's hash version isn't the one in its copy, or this release doesn't know it although the database has no newer migration | "the hash version was changed", with the batch | 1 |
| A hash version this release doesn't know, and the database has newer migrations | "use the release this database was upgraded to" | 2 |
| A table isn't the one that was made, and the database has no newer migration | "this table was replaced or changed", with its name | 1 |
| The same, and the database has newer migrations | "use the release this database was upgraded to" | 2 |
| The database can't be reached | the error | 2 |

When several apply, 1 wins over 2, and 2 over 0. With `--workspace`, the rest isn't looked at, and an unknown id ends with 2 unless a copy names it.

**When does a restore explain a missing copy?** When it didn't fail, and the copy was written while the restored backup couldn't have it any more. The command walks back through time:

1. Start now and go back to the begin of the last restore. Every copy written since then must be in the chain.
2. Jump to the time that restore's backup was taken (`taken`). The copies written in between are lost, and the restore explains them.
3. From there, go back to the begin of the last restore before that point, and so on until there is none. Each step must go back in time; a line that doesn't is left out, with a warning.

So a restore explains only what it really lost, whatever was restored before it. A copy written before the backup was taken must still be in the chain, because its seal was already there. `sealed_at` plays no part, because whoever can make a seal again can also choose its time. Tried with a small model: 100,000 random orders of seals, backups and restores gave no false alarm, and a chain made again before a backup always showed after its restore.

**Is a workspace being deleted, or did someone remove it?** The deletion log tells. An entry that was aborted doesn't count; one that was never confirmed does. The log is read with the same walk as the copies: a request or an undo from a time a restore jumped over doesn't count, because the restore took it back. A deletion from such a time stops counting only when a copy of that workspace was written since that restore began, its noted lines included. Such a copy shows that the workspace came back, so the old deletion can't hide a later removal. Without one the deletion still counts, because `taken` may be earlier than the real snapshot. The log is complete under the same rule as in `kronaut deletions list`.

| In the database | In the deletion log | It says | Ends with |
| --- | --- | --- | --- |
| The workspace is gone, copies name it | its deletion, and it counts | nothing | 0 |
| Gone | no deletion that counts, but a restore explains its copies | how many copies, and the day of the restore | 0 |
| Gone | no deletion that counts, no such restore, the log is complete | "this workspace disappeared" | 1 |
| Gone | no deletion that counts, no such restore, the log isn't complete | "can't be told without the whole deletion log", and to name the backup directory | 2 |
| Closed, with `deletion_audit_rows` over 0 | a request that counts, with no undo that counts after it | "its deletion has begun"; only the chain and the copies are checked | 0 |
| The same | no such request, but one from a time a restore jumped over | as above, "can't be told" | 2 |
| The same | no request at all, the log is complete | "marked as deleted without a request"; checked like any other | 1 |
| The same | no request at all, the log isn't complete | as above, "can't be told" | 2 |
| Open, with `deletion_audit_rows` over 0 | anything | checked like any other. If rows are missing, it adds that a deletion had begun before the workspace was opened again, which only a restore makes possible | 1 if rows are missing |
| Closed, with none deleted yet, also after the 7 days | anything | checked like any other | as for any other |

**After a restore** rows and seals are back together, so the chain matches. New seals go on from there, and may reuse a month and number that an older copy names. That is why copies are compared by hash and not by number.

**What the operator does next** is in the guide: keep the data as it is, compare with the newest backup from before the change, and change the database passwords. Kronaut repairs nothing and never seals a batch again.

## Data

One migration:

- **`audit_seals`** gains `to_at timestamptz` (the `occurred_at` of the last row) and `rows_hash hash32`, both `NOT NULL`. The table is empty everywhere, as nothing could write to it. `from_id` and `to_id` stay as the first and last row.
- **`seal_audit_rows(p_workspace uuid, p_limit integer)`**, `SECURITY DEFINER`, pinned `search_path`, `lock_timeout` 500 ms, granted to `kronaut_app` alone. It refuses any workspace but the one of `app_workspace_id()`.
- **`trg_audit_time`** gains the limit of one hour.
- `kronaut_app` keeps reading `audit_seals` and still writes nothing in it. `kronaut_operator` and `kronaut_broker` get no right on it.

Seals stay as long as their workspace. The export leaves them out (PRD-012).

## Security

- **The app can't lie to the seals.** It says when to seal, not what. A broken-into app can stop the job, which the command shows as rows without a seal. It can also write false lines into the file, but it can't change a row or a seal, so a false line alone hides nothing.
- **The app can hold up audit rows** by calling the function again and again, for at most the time of one batch each. It can already do worse to its own database.
- **What someone with the database owner's login can hide:** nothing that was sealed and copied. They can still invent a row after the newest seal; it shows as sealed late, unless its date is new or they make its seal themselves too. They can also make the app read something else than the tables the command checks, for example by changing the app role's settings. ADR-0112 names both.
- **Seals hold no personal data:** ids, counts, times and hashes. An erased person's address and IP prefix were never in them.

## Slices

An interactive session builds both, each as its own PR into `main`. There are no TASK files, because the work touches a migration, database rights and `docs/**`.

**Slice 1: sealing.** Migration, job, both files, the lines of the restore commands, glossary. Done when:

1. Every row under [Every outcome of a run](#every-outcome-of-a-run) behaves as written.
2. A transaction that wrote a row and is still open keeps the function from sealing past it, and holds up other audit rows once in a run, not once for each workspace. One that began over an hour ago can't write a row.
3. As `kronaut_app`, writing `audit_seals` fails, and so does sealing another workspace. A `VACUUM` on a month and a transaction that points to the workspace don't stop the function.
4. The hash of a fixed set of rows is the same as the one written in the test.
5. The time the lock is held for 10,000 rows is measured and stands in the PR.
6. Both restore commands write their lines with `taken`, also for a backup from before the migration, and `import` also when a media file then fails. After a command that was cut off, the next run writes them before its first seal. Without a writable data directory, or `restore-complete` without `--taken`, or with a `--taken` that lies in the future, they end with an error and have changed nothing. A refused command writes no line, and one that failed without a change writes "restore failed".
7. The backup run and the job work with files of 300 MB inside the container's memory limit.

**Slice 2: the command.** `kronaut audit verify`, the guide, `AUD-02`. Done when:

1. Every row of both tables under [`kronaut audit verify`](#kronaut-audit-verify) behaves as written, with the changes made as the database owner.
2. `AUD-02` covers a changed row, a removed row, an added row, `ip_prefix` and `ua_hash` emptied by `maintain_audit_partitions`, and a month it dropped.
3. Rewriting a row and every seal after it passes without the files and fails with them, also in a workspace that got no new seal since the last restore.
4. The function and the command give the same hashes for random rows, with every column filled and with every optional one empty.
5. These end with 0 and without a warning: two restores of one backup; an older backup, one run, then a newer backup; an older one, a new backup, a newer one, then that new backup; a backup several days old; a workspace made after the backup; a workspace made an hour ago; a workspace deleted between the given `--taken` and the real snapshot; an import into an empty data directory with the old copies given by `--copies`; and a further seal after each. The import without them ends with the warning about how far the copies go back.
6. These still end with 1 after a backup and its restore: a chain made again with earlier `sealed_at`, all seals of a workspace removed, its newest seals removed with their rows, and a workspace removed as a whole, also one that was deleted before and came back with a restore. So do a changed chain followed by a restore that failed, a row added in a month without a seal, and `audit_events` replaced by a view.
7. After a tampered row, a second one in a later batch is reported too.

**Docs:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Operations](../architecture/11-operations.md) with the job, the file and how long seals stay, [Security tests](../reference/security-tests.md) without the "waits" note, the [Roadmap](../architecture/09-roadmap.md) and the [Self-hosting guide](../guides/self-hosting.md). The command's texts are in English, Slovak and Czech.

## Decisions

| Decision | Reason |
| --- | --- |
| Every hour, not every day | It shortens the time in which a change leaves no trace. A quiet workspace gets no seal |
| A batch ends at a time, not at an id | Ids are made in another order than transactions begin, so a range of ids could take in a row later |
| A separate `rows_hash` | The chain can be checked after the rows are gone |
| The copy goes to a file, not to the log | Container logs don't outlive an upgrade |
| `sealed_at` is part of the hash | Without it, nobody could tell later that old rows were sealed late |
| A restore is noted in the file, not read from the database | `restore_epoch` comes back with the backup, so two restores of one backup would look alike, and a database login could raise it |
| A restore explains by when its backup was taken, not by the seals in it | Whoever can write seals can choose their times and numbers, but not when the file got its lines |
| `restore-complete` asks for the time of the snapshot | Without it, nobody can tell a seal the restore lost from one that someone removed before |
| Checking is a command, not a job | A job would run with what the app may do, and report to whoever may have broken in |

## Open questions

None that stop the build.
