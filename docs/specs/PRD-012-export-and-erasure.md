# PRD-012: Workspace export, workspace deletion and erasing a person

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

This covers [#358](https://github.com/Fredyss/kronaut/issues/358). Today nobody can take their data out of Kronaut or have it removed. Only the columns and the `deletion_receipts` table exist.

After this PRD:

- an owner downloads their workspace as a zip that holds nothing from another workspace;
- an owner deletes a workspace, can take that back for 7 days, and then it is gone, with a receipt;
- a person is erased, and the audit log keeps only their bare id.

It matters before Kronaut hosts anyone else's data. The first self-hosted release doesn't wait for it.

## Scope

**In:**

- An export of one workspace: its data as JSON, and its media files.
- Deleting a workspace: the request, 7 days to undo, the final delete, the receipt.
- Erasing a person who has an account, by themselves or by the operator.
- Erasing a reviewer: someone outside the workspace whose address a review link holds.
- Commands for the operator, also to repeat a deletion after a restore.
- Security test `TEN-03`.

**Out (non-goals):**

- Importing an export into another server. The [backup](../guides/self-hosting.md) moves a whole server; the export is a copy for the owner.
- A file with one person's data over all workspaces.
- Removing posts from the networks. What was published stays there, and the app says so before a deletion.
- Making and removing members. That is ADR-0106's work; it can reuse the steps of [Erasing a person](#erasing-a-person).
- Ending a subscription. No billing exists yet; Phase 3 must end it before the organization row goes.
- The legal check of what happens to audit rows. It stays open in [Licensing](../architecture/12-licensing.md) and blocks the hosted launch, not this build. Until then [ADR-0107](../adr/0107-deleting-workspaces-and-erasing-people.md) holds: they go with the workspace.

## Terms

The [Glossary](../../GLOSSARY.md) gains these, each in the slice that builds it:

- **Workspace export:** a copy of one workspace's data and media, made for an owner and kept for 3 days at most. Avoid: backup, which is a copy of the whole server.
- **Closed workspace:** a workspace that is going to be deleted. Nobody gets in and nothing new is sent.
- **Grace period:** the 7 days in which an owner can undo the deletion of a closed workspace.
- **Deletion receipt:** the lasting record that a workspace, an organization or an account holder was removed, with an id, two times and counts, never a name.
- **Deletion log:** the list of every deletion and erasure that survives a restore, so an operator can repeat them.
- **Erase:** remove what identifies an account holder or a reviewer for good, while what they made or decided stays. A workspace is deleted, not erased.

"Erasing a person" below means an account holder. A [reviewer](../../GLOSSARY.md) has no account and is erased separately.

## Who may do what

| Action | Who | Also needs |
| --- | --- | --- |
| Make, see and download an export | owner of the workspace | confirming within the last 10 minutes, for making and for downloading |
| Delete a workspace | owner | the same, and typing the workspace's name |
| Undo a deletion | any owner of it | confirming within the last 10 minutes, because keys, agents and series start working again (ADR-0098) |
| Erase oneself | the person | confirming within 10 minutes, and typing their address |
| Erase a reviewer | owner or admin | confirming within 10 minutes |
| Delete a workspace or undo that, erase a person, from the command line | the operator | `--yes`; without it the command only says what it would do |

- **Two new actions**, `workspace:export` and `workspace:delete`, join `NEVER_GRANTABLE_ACTIONS`. The admin role loses them the way it loses `billing:manage`. No API key, agent or reviewer can have them, and all routes are `session` only.
- **Confirming** uses `POST /v1/auth/reauthenticate`, so it follows PRD-009 to the authenticator code without a change here. The check compares the session's `reauthenticatedAt` with 10 minutes and answers 403 `forbidden` with the detail `reauth_required`, as approving does with 12 hours. It is one helper, which step 4 of [ADR-0098](../adr/0098-second-factor-sign-in.md) takes over.
- **Erasing a reviewer** uses the existing `settings:write`.

## Exporting a workspace

1. The owner opens Settings → Workspace data and presses "Make an export". The page says what goes in and that it holds personal data of members and reviewers.
2. A job builds the zip. The page shows its state. One export per workspace is made at a time.
3. When it is ready, every owner gets an email with a link to the page, never to the file. So a second owner learns of it too. Without mail set up the page is the only sign.
4. "Download" asks to confirm, then the browser downloads the file.
5. The file is deleted after 3 days, or earlier: with "Delete now", when a newer export is ready, when a channel's data or a post's statistics have to be wiped, or when a reviewer is erased. The list keeps the row for 30 days.

### What the zip holds

```text
manifest.json              format, version, workspace id, time, row count per file, media that were missing
data/<table>.json          one JSON array per table, one row per line
media/<media id>.<ext>     the stored master of each file
logos/<logo id>.png        each logo of a brand (ADR-0105)
```

- **Names are those of the schema**, and ids are the raw uuids, so rows can be joined. `format` is `kronaut-workspace-export` and `version` starts at 1. A dropped or renamed column raises it; a new one doesn't.
- **All data files show one moment.** They are read in one read-only transaction at `REPEATABLE READ`. `withTenant` has no such option today, so slice 1 adds one.
- **Media are copied after that transaction.** A file that was removed meanwhile is listed under `missing` in the manifest, and the export still succeeds.
- **Text in the zip isn't translated,** because it holds data only. The guide explains the layout.

### Every table is in or out on purpose

One list names every table and column as exported or left out with a reason. A database test compares it with `information_schema`, so a table or column added later fails the test until someone decides.

| Left out | Why |
| --- | --- |
| `account_credentials`, `grant_tokens`, `oauth_codes`, `review_sessions`, and in other tables every column with a ciphertext, nonce, wrapped key or token hash | secrets |
| `idempotency_keys` | stored answers, gone within days |
| `publish_attempts.worker_id`, `provider_state` and `provider_state_v` of destinations and their items, leases, claim ids, `media_assets.storage_key` and `upload_expires_at`, `brand_logos.storage_key`, `short_links.clicks_due_at` | internal state; `provider_state` can hold a network's upload handle |
| `memberships.email_muted` | belongs to one member |
| `media_imports`, `media_renditions`, `account_metric_pulls`, `destination_metric_pulls` | work in progress, or made again from the master |
| `notifications`, `webhook_events`, `webhook_deliveries`, `channel_incidents` | copies of what other tables say, or belonging to one member |
| `audit_events.ip_prefix`, `ua_hash`, `idempotency_key`, and `audit_seals` | technical traces of persons, and hashes that need them |
| `workspace_exports` | says nothing about the work |
| `assistant_runs`, `assistant_settings` | nothing reads or writes them any more ([ADR-0118](../adr/0118-people-bring-their-own-agent.md)) |
| Everything without a `workspace_id` | belongs to the server, except the first three below |

Four tables don't follow the usual tenant rule and still give rows, each with its own filter:

- `workspaces`: the one row. `organizations`: id and name only.
- `users`: only id, name and email of the current members, through `workspace_member_profiles()`, into `data/members.json` with their role.
- `provider_apps`: **only rows whose `workspace_id` is this workspace.** RLS also shows the server's own apps here, so the query must filter itself. Without the secret columns.

A webhook's address and a feed's address are exported as they are, since an owner sees both in the app. Such an address can contain a token, so the page and the guide say that.

### The file

- Each run writes its own `<data dir>/exports/<export id>.<run id>.part` with mode 0600 and stores the run id on the row. Finishing locks the row, and only the run whose id still stands there renames its file to `<export id>.zip` and sets `ready`. The folder lies next to `media/`, so the nightly backup doesn't copy it.
- A run ends itself after 3 hours, before the job queue would release its lock at 4 hours.
- The jobs use their own queue, `workspace-export`, one at a time, so exports never take more than one worker slot from publishing.
- Its path comes from the export's id in the database, never from a request or a job.
- Before it starts, the job deletes older part files of this export, adds up the media sizes and stops with `no_space` if less than that plus 1 GiB is free.
- Media are stored and JSON is deflated.

### Every outcome of an export

States: `queued`, `running`, `ready`, `failed`, `expired`.

| Event | Effect | What the owner sees |
| --- | --- | --- |
| Request, none queued or running | row `queued`, job added in the same transaction, `workspace.export_requested` in the audit log | "Being made" |
| Request while one is queued or running, also two at once | nothing new; a partial unique index decides | 409 `conflict` |
| Request after 10 in 24 hours | nothing | 429 `rate_limited` |
| The job finishes | `ready`, size and expiry stored, the older `ready` export becomes `expired`, email queued; after the commit the older file is deleted | "Ready", size and end date |
| The file is gone before the email goes out | the email says an export was made and has been deleted | an email |
| A channel's profile or statistics are wiped (ADR-0057, ADR-0060, ADR-0068) or a reviewer is erased while one is made | the run fails and is tried again, so the file never holds what was wiped or erased | still "Being made" |
| The same while one is `ready` | it ends at once; the hourly cleanup deletes the file | "Expired" |
| The job fails with an error | the part file is deleted, tried again up to 3 times from the start | still "Being made" |
| The third try fails | `failed` with `internal` | "Failed", with a button to try again |
| Too little disk space | `failed` with `no_space`, no retry | "The server has too little space" |
| The process dies in the middle | the job queue runs the job again with a new run id, which first deletes the old part file | still "Being made" |
| A run reaches 3 hours | `failed` with `timed_out`, no retry | "Failed" |
| A row is `queued` or `running` but no job for it can still run: none is left, or its tries are used up and nothing holds it | the hourly cleanup sets `failed` with `timed_out`, so it can't block exports or the deletion for good | "Failed" |
| Two runs of one export overlap | each has its own part file; the run whose id no longer stands on the row deletes its file and ends | nothing |
| A job finishes after its row became `failed` | only a `running` row with this run's id can become `ready`, so the file is deleted | stays "Failed" |
| The job runs again after `ready`, `expired` or `failed` | nothing | nothing |
| The payload names an export of another workspace | nothing is found under RLS, nothing is written, one log line | nothing |
| The owner loses the role while it runs | it finishes; the download checks the role | 403 for them |
| Deletion is requested while it is queued or running | the deletion is refused | 409 `conflict` |
| 3 days after `ready`, or "Delete now" | the file goes first, then `expired` | "Expired" |
| Download of anything but `ready` | none | 404 |
| Row is `ready` but the file is gone, for example after a restore | `expired` | 404 |
| A file without a row, or one that is neither the zip of a `ready` row nor the part file of its current run | the hourly cleanup deletes it | nothing |

## Deleting a workspace

1. The owner presses "Delete workspace" in Settings → Workspace data. The dialog says what happens, offers an export first, and asks for the workspace's name.
2. The request sets `deletion_requested_at`, writes `workspace.deletion_requested`, and queues the job that stops the posts. From that commit on the workspace is closed.
3. Every owner gets an email with the workspace's name, the date it will be removed and how to undo it. It is the last email about it, because afterwards the addresses are no longer linked to the workspace.
4. For 7 days, an owner who signs in sees the workspace as "Will be deleted on …" with "Undo deletion". Members don't see it at all.
5. After 7 days it is removed, and a receipt is written.

A person left without any workspace sees a page that says so, with sign-out and their account settings. Today the web app reads `workspaces[0]` in 28 places and has no such page.

### What a closed workspace does

| Part | During the grace period |
| --- | --- |
| Members, API keys, agents | refused as if they weren't members: `bindUserIn` and `bindGrantIn` ask `isOpen` and return nothing |
| Review links | refused the same way in `bindReviewer`; making a review session is refused too |
| `scheduled` and `retry_wait` destinations | go to `canceled/workspace_deleted` |
| `publishing` destinations | `cancel_requested_at` is set, so they stop after the current step, as with a normal cancel. Every place that ends such a cancel, the lease reaper included, writes `workspace_deleted` instead of `user_canceled` when the workspace is closed |
| `verifying` destinations | checked to the end, because that sends nothing |
| Drafts, and what is blocked, failed, unconfirmed or waiting for a person | stay as they are; none of them goes out by itself |
| The claim | checks the workspace first and cancels with `workspace_deleted`, so nothing slips out before the job reaches it. The write-ahead before a public send also reads, without a lock, that the workspace is open. If it is closed, the run ends like a requested cancel, with `workspace_deleted`, so a run that is still uploading stops there |
| Feeds that are active | paused with the reason `manual` in the transaction of the request. `close` writes that itself, since the feeds' own code lies above it |
| Series, evergreen, time zone recompute, metrics, emails, webhooks | skipped |
| Imports of a file from a link that are waiting or running | end as failed (`stalled`), and an undo doesn't bring them back: whoever needs the file imports it again. A feed item that waited for its picture goes on without it, as after any failed import |
| Token refresh, network data rules (ADR-0057, ADR-0060), retention, media cleanup | go on (only unused brand logos wait), so an undo finds working channels and no deadline is missed |

Every cron task or job that goes through all workspaces must say whether it `skip`s or `visit`s a closed one. There is no default, so a new task has to choose ([Modules](#modules)). The webhook sweep joins `workspaces` instead.

A run that began before the request must not take the closed workspace for a lost owner, because `schedulerPrincipal` now returns nothing. So series, evergreen and feed runs check inside their transaction that the workspace is open, and otherwise end without changing anything. That check is the first lock in the run's transaction and takes the workspace row `FOR SHARE`; the request, the undo and the stop job take the same row, `FOR NO KEY UPDATE`, before posts and feeds. The request and the undo lock the session and the membership before it, and the last transaction locks the memberships before it deletes. So neither waits for the other in a circle. An import of a file is the exception: it has no next run that could pick it up, so it ends as in the table.

**Undo** first cancels every destination the stop job hasn't reached, as that job would, then clears the date, writes `workspace.deletion_undone` and opens the workspace. Keys, agents and links work again. Canceled posts stay canceled and can go back to draft; the page says how many. Series and evergreen posts go on from their next time. An evergreen post whose own destination was canceled fills no slot on that channel until that destination is back in draft; the page counts these too. Feeds stay paused until someone resumes them, because a resumed feed posts what it missed, up to 5 items per check. So nothing is published late because of an undo.

### The final delete

An hourly job, `workspace_deletion`, takes each workspace whose grace period is over. Every step can run again, and each one first locks the workspace row and checks the date again.

1. **Channels.** Each one that isn't disconnected yet becomes `disconnected` with the reason `workspace_deleted`, channel by channel: the app queues the revoke, then the broker ends the channel (`channel.end`) after checking itself that the 7 days are over, so its token is revoked at the networks that support it. Without an answer of the broker the run fails before any file goes, and the next hour tries again.
2. **Wait.** The job goes on only when the last channel was disconnected at least 2 hours ago. The 8 tries of `revoke_credential` fit in that time. A network that is down longer doesn't stop the deletion: the token is deleted here and runs out there.
3. **Files.** Media masters, renditions, unfinished uploads and exports are deleted from the disk. Media keys are built from the workspace's id, so no other workspace shares one. The rows still exist, so a crash here loses no key.
4. **Audit rows**, in batches of 10,000, through `purge_workspace_audit`. It adds each batch to a counter on the workspace row in the same transaction, so a restart loses no count.
5. **The rest**, in one transaction, through `delete_workspace`: remaining audit rows and seals, the workspace row with everything that hangs on it, the organization if this was its last workspace, and the receipts.

`DELETE FROM workspaces` was tried on the schema at `d428789` as `kronaut_app`, with posts, destinations, approvals, comments and media in the workspace: the cascade runs and leaves only the audit rows. Slice 2 turns that into a test that fills every tenant table.

### Every outcome of a deletion

| Event | Effect |
| --- | --- |
| Wrong name typed | 422 `unprocessable`, nothing changes |
| Requested twice | the second gets 404, as the workspace is already closed |
| A post is being sent at the moment of the request | the step in progress finishes and is recorded; the rest stops. The dialog says so |
| The stop job fails or dies | tried again; the claim keeps every post from going out meanwhile |
| A series, evergreen or feed run is under way at the request | it finishes before the request commits, or sees the closed workspace and changes nothing. Never `owner_lost` |
| Undo after a stop job that never ran | the same: the undo cancels everything that was still `scheduled` or `retry_wait`, so no old plan comes back to life |
| Undo within 7 days, by the database's clock | the workspace opens |
| Undo while the stop job runs | both lock the workspace row, so one waits for the other. The undo cancels what is left in its own transaction, and the job ends when it holds the lock and `deletion_requested_at` is null. So it never cancels what an owner planned after the undo |
| Undo after 7 days | 409 `conflict`: files may already be gone. A trigger enforces it, not only the route |
| Undo and the final job at the same moment | the trigger and the job both compare with `clock_timestamp()` once they hold the row lock, not with `now()`, which is the start of the transaction. So an undo that waited for the lock past the 7 days is refused, and one that waited for the delete itself finds no workspace |
| The final job dies at any step | the next hour starts at step 1 and finds less to do |
| A file can't be deleted | that workspace waits for the next hour, `cron_runs` shows the failure, others go on |
| `delete_workspace` is called too early | it raises an error and changes nothing |
| Publishing is paused for the server | no final delete. It waits for the operator |
| The server is restored from a backup made during a grace period | the 7 days start again at `import` or `restore-complete`, since the backup can't know about a later undo. `deletions list` names a workspace whose undo is in the log |
| The server is restored from a backup made before the request | the workspace is back. See [Backups](#backups-and-restores) |
| The only owner is erased during the grace period | the deletion goes on and nobody can undo it, the operator included, because the workspace would open without an owner. The trigger refuses it |

**Operator commands:** `kronaut workspace delete <workspace id>` starts the same 7 days, for a workspace whose owner is gone and after a restore. `kronaut workspace undo-deletion <workspace id>` undoes it.

## Erasing a person

In Settings → Account, "Erase my account" shows what will happen: which workspaces the person leaves, and how many scheduled posts, series and feeds of theirs will stop. The operator does the same with `kronaut user erase <email or user id>`.

**Refused while the person is the only owner of an open workspace:** 409 `conflict`, naming those workspaces. They make someone else owner or delete the workspace first. Until ADR-0106's work makes the first possible, the page offers only the second.

It happens at once and can't be undone. One function, `erase_person`, does all of it in one transaction:

| Data | What happens |
| --- | --- |
| `users`: email, name, password, authenticator seed and counters, time zone | set to null; the language goes back to `en`; `erased_at` is set. The row stays, since what the person made points to it |
| `sessions`, recovery codes, passkeys | deleted |
| `memberships`, `access_scopes`, `notifications`, open `oauth_codes` | deleted |
| API keys and agents they sponsor, standing approvals they gave or that belong to those keys, and review links they made | revoked, as when a member leaves ([ADR-0106](../adr/0106-team-members-join-by-invite.md)) |
| Their votes on open approval requests | void. A finished approval stands |
| Invites to their address, once ADR-0106 is built | an open one ends; the address goes from every one |
| `security_events` | deleted; one `user.erased` without details is added |
| `comments.author_name` on their comments | set to null. It holds a copy of the name |
| `idempotency_keys` they made | deleted in every workspace. A stored answer to a comment holds their name |
| `organizations.name` | nothing to do any more: `kronaut user create --owner` puts the owner's name there today. The migration of slice 3 renames each organization after its oldest workspace, and the command uses the workspace's name from then on. Comparing names at erasure would miss a name that was changed since |
| Audit rows | kept with the bare id, as the issue asks; `ip_prefix` and `ua_hash` of theirs are set to null now instead of after 90 days. Seals don't cover those two. Each workspace they leave gets one `member.erased` |
| Posts, comments and decisions they made | stay, with the bare id. They belong to the workspace |
| `deletion_receipts` | one row of kind `user` |

- **What they, their keys or their agents scheduled** stops at once, as ADR-0106 sets it for a member who leaves: destinations and waiting parts are blocked, one under a standing approval that ends goes back to draft or is blocked if part of it is live, and series, feeds and evergreen posts pause. Colleagues see it in Needs action and can take it over. `erase_person` does this in the database for every workspace of the person, closed ones included, which app code can't reach. The step for one workspace is an SQL function of its own that `erase_person` calls. ADR-0106's removal can use it too, and lists it as an entry point if the app calls it directly.
- **In the app** they appear as "Erased person" wherever a name was shown. An empty name can't say that, because a member may have none. So `workspace_erased_people()` returns the ids of erased people that rows of the workspace point to, and a comment's author gains `erased: boolean`.
- **Their address is free again.** A new account with it is a new person with a new id.
- **Instance admins:** the command reminds the operator to take the address out of `KRONAUT_INSTANCE_ADMINS`.
- **No email** confirms it, since the address is gone. The page or the command does.
- **Channels they connected** stay with the workspace, with their name. That can be the person's own name, as with a personal LinkedIn profile, and posts keep a copy of it. The dialog says so.
- **Text people typed** isn't searched. A name inside a post, comment or note stays until someone edits it. The dialog says so.
- **Review links another workspace sent to the same address** stay, since that workspace decides about them. The dialog names this too, and [Erasing a reviewer](#erasing-a-reviewer) removes them.

A test lists every column that points to `users` or can hold a person's data, each with what erasing does to it. A new one fails the test until someone decides, as with the export. The columns of PRD-009 join it.

### Every outcome of an erasure

| Event | Effect |
| --- | --- |
| Two owners of one workspace erase themselves at once | the function locks the workspaces in id order before it counts owners. The second is refused |
| Run again for an erased person | nothing changes, no second receipt. The route can't be reached, as the session is gone |
| The answer is lost | the person is signed out; signing in fails as for an unknown address |
| A sign-in or password change runs beside it | both lock the user row, so no session outlives the erasure |
| An email or job for them is still queued | it finds no address and ends |
| An export of a workspace they were in exists | it still holds their name, for 3 days at most |
| It fails in the middle | nothing changed; try again |

## Erasing a reviewer

A review link holds the address and name of someone without an account. In Settings → Review links, "Erase this reviewer" covers every link to that address in the workspace. Another workspace that invited the same person does it for itself, since each one decides about its own data. There is no operator command: apart from a restore, which ends every link, only a member revokes one.

1. Every link that isn't revoked yet is revoked as with "Revoke", expired ones too, because an expired link's vote still counts. So their approvals on open requests stop counting. A request that is already approved stays approved, as after a normal revoke; the dialog lists the scheduled posts that rest on one, so the owner can cancel them. An owner or admin reaches every link of the workspace, so none is skipped.
2. In the same transaction `erase_reviewer` replaces the address by `erased-<link id>@erased.invalid` in `review_links`, `comments` and `approval_decisions`, removes the names, and deletes their review sessions and the stored answers in `idempotency_keys` that belong to those links.

The decision itself stays with its time and link id, so the log still shows that a reviewer approved. The placeholder keeps the CHECKs and the "one person, one vote" index valid: one address with several links gets the placeholder of its oldest link everywhere. `trg_review_link_guard` and the update guard of `approval_decisions` get one exception each: from a real address to such a placeholder, with no other column changed, except the invitee's name on the link. A placeholder can't be typed into a new link.

A finished export ends at once and one being made starts over, as when a channel is wiped. Asking for an export, finishing one and ending them take one lock per workspace, so an export asked for at that very moment waits and is made without the address. A copy someone downloaded is theirs to handle. Running it again finds nothing and changes nothing. Erasing a reviewer writes `reviewer.erased` with the link ids and no address, and no receipt, because `deletion_receipts` has no such kind and the audit row says the same.

## Backups and restores

- **A backup still holds what was erased** until it rotates out: about 5 weeks with the default 7 daily and 4 weekly archives, longer when backups fail. The dialogs and Operations say so.
- **A restore can bring erased data back,** and container logs don't outlive an upgrade. So every deletion request, undo, final deletion and erasure appends one line to the deletion log, `<data dir>/deletions.jsonl`: kind, ids and time, never a name or address. The line is written and synced as the last step before the commit, once every check has passed, and a second one confirms it after the commit. A refused action therefore leaves no line. When the transaction surely rolled back after the line, an "aborted" line follows; when the answer to the commit is lost, none does. So a crash can leave a line without its confirmation, but never miss a deletion. If the first line can't be written, the action fails. The one exception is a deletion that Meta asks for: its channels are emptied first, and a job writes the line from the audit log afterwards, so a full disk never holds such a deletion up. That line is written once the deletion is certain, so it needs no confirmation. If the database is put back before the job has run, the line is missing.
- **The nightly backup adds the file's new lines to a copy** next to the archives, where rotation leaves it alone. It only ever adds lines, so an empty file on a new data volume can't wipe the copy. The copy is for the loss of the data volume. Deletions since the last nightly run are then not recorded anywhere, and Operations says so.
- **`kronaut deletions list [--since <date>] [--file <path>]`** prints the receipts and the closed workspaces. It also reads the file and prints what the file says was deleted, or requested and not undone, and the database still has open. A closed workspace whose latest confirmed line is an undo, with no later request line, confirmed or not, is marked "undone", because a restore closed it again and it would be deleted after 7 days. A line without its confirmation is shown as "unconfirmed, check first", and an unconfirmed undo never hides a request. By default it reads the live file, because after a restore only that one knows the deletions made since the archive. `--file` adds the copy, for when the data volume is lost: the command then reads both. An unreadable `--file` is an error. A channel that a request through Meta emptied is listed when the file knows the deletion and the database doesn't. One emptied longer ago than the 400 days of the audit log is marked and gets the same "unconfirmed, check first", because it may have been connected again since.
- **A new log never looks complete.** The server creates the file at start when it is missing, and writing a line does so too. Its first line holds a random log id, and `instance_state.deletion_log_id` keeps the id of the first log. The server fills that column only while it is empty. `deletions list` compares the two. If they differ or the live file is missing, it says that earlier deletions may stand only in the copy and names `--file`, until it is given a file with that id. So the operator is warned also after a new deletion has filled the new file, and an intact server never shows the note. A backup from before slice 2 has no id to compare. So when `import` finds no live file, it creates and syncs one, marked "after import" in its first line, before the restore commits. The server never stores the id of a marked log, and `deletions list` shows the note for one until `--file` is given, or the file with the stored id if there is one.
- **Unfinished lines:** `logged` first ends a last line that a crash cut off, so the next line stays readable. `readLog` reports a line it can't read instead of skipping it.
- **After a restore** the operator runs it, in this order: `workspace undo-deletion` for each workspace marked "undone", `workspace delete` for each one that was deleted or whose deletion was requested, then `channel delete-data` for each channel that Meta asked to empty, then `user erase`. The other way round, an erasure could leave an "undone" workspace without an owner, and it could never be opened again. `deletions list` prints the commands in this order. `import` and `restore-complete` both print this as a reminder, with the date until which an undo is still possible: 7 days after the restore, also while publishing is paused, with the need for `--file` on a new data volume. If someone handed a workspace over after the backup, `user erase` refuses them as its only owner again. The restored account can sign in and hand it over; see [Open questions](#open-questions) for when nobody can reach that person.
- **Reviewers have no receipt.** Their line in the file holds the workspace and link ids, and an owner or admin repeats it in the app. `deletions list` reads the address of a link that came back from the database, since the page lists links by address.

## Data

Each slice adds one migration with the next free number.

**Slice 1:** `workspace_exports (workspace_id, id, requested_by_user_id, state, run_id, outdated, error_code, bytes, created_at, started_at, finished_at, expires_at)`, with the usual tenant key, RLS and grants, CHECKs on `state` and `error_code`, and a unique index on `workspace_id` where the state is `queued` or `running`. `ID_PREFIXES` gains `workspaceExport: 'wexp'`.

**Slices 2 to 4** need functions that [ADR-0056](../adr/0056-least-privilege-global-tables-third-revision.md) doesn't list. [ADR-0107](../adr/0107-deleting-workspaces-and-erasing-people.md) adds them:

| Function | Role | Does | Guards itself with |
| --- | --- | --- | --- |
| `auth_user_closed_workspaces(p_user)` | app | id, name and date of closed workspaces the person owns | returns rows only for the acting user |
| `sweep_deletable_workspaces(p_limit)` | app | ids whose grace period is over | the sweep rules; empty while paused |
| `list_pending_deletions()` | operator | id and request date of closed workspaces, for `deletions list` | ids and dates only |
| `instance_set_deletion_log(p_id)` | app | stores the id of the first deletion log | only while the column is null |
| `purge_workspace_audit(p_workspace, p_limit)` | app | deletes up to 10,000 audit rows of one workspace | grace period over, not paused |
| `delete_workspace(p_workspace)` | app | step 5 of the final delete, counts included | the same, and no channel still connected |
| `erase_person(p_user, p_surface)` | app | the table under [Erasing a person](#erasing-a-person); `p_surface` is `ui` or `cli`, for the audit rows | the acting user is that person; the command acts as them, as `reset-password` does today |
| `workspace_erased_people()` | app | ids of erased people that rows of the current workspace point to | the current workspace only, ids only |
| `erase_reviewer(p_email_normalized)` | app | step 2 of [Erasing a reviewer](#erasing-a-reviewer) | the current workspace and an acting member only, every link to the address revoked |

The five decisions behind these functions, with their alternatives, are in [ADR-0107](../adr/0107-deleting-workspaces-and-erasing-people.md).

Further changes in slice 2:

- **The app loses `DELETE` on `workspaces`.** Today one injected statement could remove a workspace. Afterwards the database itself keeps the 7 days.
- **A trigger on `workspaces`** lets `deletion_requested_at` change only from null to `now()`, or back to null within 7 days by `clock_timestamp()` while the workspace has an owner. Without it the app could date a request back. A caller other than the app role may also move a set date to `now()`; the next point needs that.
- **`instance_mark_restored()`** sets `deletion_requested_at` to `now()` where it is set. `import` runs it in the same transaction as the restore, so a refusal here would undo the whole restore. The migration starts from the newest version of the function and keeps what is there: a restore ends every session and every review link, and pauses API keys, agents, standing approvals and webhooks.
- **`workspaces.deletion_audit_rows`** (`bigint NOT NULL DEFAULT 0`) is that counter. Only the function may write it, and the receipt adds it to the rows `delete_workspace` still removes.
- **`instance_state.deletion_log_id`** (`uuid`, null at first). The app can only read it and fills it through the function above; see [Backups](#backups-and-restores).
- **`sweep_due_webhook_deliveries`** leaves out closed workspaces.
- **`auth_lookup_grant_token` and `auth_lookup_review_link` stay as they are**; the binding refuses.

The exact lists of TEN-04 to TEN-07 in `packages/db/test/privileges.sql` change with each migration.

**Receipt counts** are numbers only: posts, media files, channels, members and audit rows for a workspace; workspaces for an organization; workspaces left and keys revoked for a person.

## Interfaces

| Route | Action | Answer |
| --- | --- | --- |
| `GET /v1/workspaces/:workspaceId/exports` | `workspace:export` | the exports of the last 30 days |
| `POST /v1/workspaces/:workspaceId/exports` | `workspace:export` | 202 with the export; 409 while one is being made |
| `GET /v1/workspaces/:workspaceId/exports/:exportId/file` | `workspace:export` | the zip; 404 unless `ready` |
| `DELETE /v1/workspaces/:workspaceId/exports/:exportId` | `workspace:export` | 204; 409 while it is being made |
| `POST /v1/workspaces/:workspaceId/deletion` | `workspace:delete` | `{name}` → `{deleteAfter}`; 422 for a wrong name; 409 while an export is being made |
| `GET /v1/me` | `self` | plus `closedWorkspaces: [{id, name, deleteAfter}]`, for owners |
| `POST /v1/me/closed-workspaces/:closedWorkspaceId/undo-deletion` | `self` | `{canceledPosts, evergreenPosts}`, which the page shows; 404 unless they own it; 409 after 7 days |
| `GET /v1/me/erasure` | `self` | what erasing would do, and which workspaces block it |
| `POST /v1/me/erasure` | `self` | `{email}` → 204 and the session cookie cleared; 422 for a wrong address; 409 as the only owner |
| `GET /v1/workspaces/:workspaceId/review-links/:reviewLinkId/erase-reviewer` | `settings:write` | `{reviewLinkIds, scheduledPosts, posts}`: the links to that address, and the number and the next 50 of the scheduled posts that rest on an approval through them |
| `POST /v1/workspaces/:workspaceId/review-links/:reviewLinkId/erase-reviewer` | `settings:write` | 204; 409 when a new link to the address was made at that moment |

- **Undoing a deletion is a `self` route** because the caller is no longer bound to the closed workspace, and `registry.ts` allows no `:workspaceId` on such a route. The handler checks that they own it.
- **The zip needs a new response encoding.** `ResponseEncoding` in `packages/contract` knows `json` and `text`. Slice 1 adds `zip`: a stream with its length, `Content-Type: application/zip`, `Content-Disposition: attachment` and `Cache-Control: no-store`. A download writes `workspace.export_downloaded` before the first byte.
- **The page builds the link through the SDK and lets the browser open it,** so a large file never sits in memory. The download dialog always asks for the password first, so the link doesn't end in an error page.
- **Idempotency keys** ([ADR-0040](../adr/0040-idempotency-keys-for-every-write.md)) apply to making and deleting an export. Erasing a reviewer takes none, because a kept key puts the handler inside a larger transaction, and the deletion log needs its own commit; repeating it changes nothing. ADR-0107 records that exception to ADR-0040. The `self` routes can't take one, because keys belong to a workspace, and the deletion can't replay one, because the closed workspace no longer lets the caller in. A repeat of those is refused or changes nothing, as the tables say.
- **Every writing route** gets its entry in `apps/server/src/access/audit/coverage.test.ts`.
- **Mail:** a new job `workspace_notice` with ids only (`workspaceId`, `userId`, `notice`) for `export_ready` and `deletion_requested`. The texts live in `packages/i18n/messages/mail/`, the commands' texts in `messages/cli/`, each in en, sk and cs.

## Modules

Folders of one tier may not import each other ([Scheduling flow](../architecture/14-scheduling-flow.md#direction)), and the commands in `actors/cli` need the same logic as the routes. So what both use lies below tier 1.

| Module | Its interface | What it hides |
| --- | --- | --- |
| `base/workspaces/open.ts` | `isOpen(trx, id)` reads. `lockOpen(trx, id)` holds the row for a run, `lockToChange(trx, id)` for `close`, `undo`, `stopPosts` and `finish`. Both come first in their transaction | the column and the lock modes. Binding, claim, write-ahead, finalize, the lease reaper and the runs all ask here |
| `infrastructure/jobs/workspace-sweep.ts` (exists) | one `visitWorkspaces(deps, {closed: 'skip' \| 'visit'}, visit)`. It returns how many workspaces failed, and `visit` can end the walk | paging and the closed ones. `sweepCron` uses it, and so do the seven loops that page by hand today |
| `infrastructure/deletion-log/` | `logged(action)`, where `action` opens and commits its own transaction and gets `record(entry)` to call last before the commit; `readLog(files)` | the order of line, sync, commit and confirmation, and the first line of a new file |
| `flow/workspace-deletion/` | `close(id, by)`, `undo(id, by)`, `stopPosts(id)`, `finish(id, files)`; `by` is the owner or the operator, for the audit row | everything under [Deleting a workspace](#deleting-a-workspace). Routes, jobs and commands are thin callers |
| `identity/erasure/` | `previewErasure(userId)`, `erasePerson(userId, surface)` | the checks and the call of `erase_person` |
| `actors/review-links/` (exists) | gains `previewReviewerErasure` and `eraseReviewer`, each for one link of a workspace and the member who acts | it owns links and their revoking, so the erasure of a reviewer belongs there |
| `actors/workspace-export/` | `request` and `list` for a workspace; `run`, `open` and `remove` for an export; `cleanUp` for the hourly task | the table list, the zip, run ids and paths |

- **A failed workspace must stay visible.** Meta's data deletion marks a request complete only after every workspace went well, and the cleanup tasks report a failure to `cron_runs`. So each caller of `visitWorkspaces` throws when the count isn't 0, before it records anything as done. Slice 2 tests that for Meta's job with one failing workspace.
- **Files are the one real seam.** The final delete must remove media and exports, and both live in tier 1, above it. So `flow/workspace-deletion/` takes a list of `WorkspaceFiles` with one method, `removePage(trx, workspaceId, after)`, which runs in a transaction that holds the workspace row, so a pause stops the next page. Media and exports each supply one, and the wiring in `cron.ts` passes them in. Scheduling flow rejects callbacks passed between folders in general, so slice 2 adds this exception and its reason there. Nothing else gets an interface of its own, because it would have a single implementation.
- **Canceling moves down one tier.** `cancelLocked` in `flow/posts/schedule/cancel-locked.ts` takes a request and only knows `user_canceled` and `skipped_manual`. It imports nothing above `steps/`, so it moves to `steps/publish/cancel.ts`, and takes who acts and why, as `endDestinationCover` does. The stop job, the undo and today's routes then share it.
- **Tests go through these interfaces.** The outcome tables are tested on `close`, `undo`, `finish`, `erasePerson` and `run`. The routes and commands get one test each for rights and wiring.
- `tools/lint/folders.ts`, `tools/lint/feature-imports.json` and the tier table in Scheduling flow change with each slice.

## Permissions and security

- **TEN-03 `worker_export_isolation`.** Two workspaces hold the same kinds of rows with different ids, texts and files, plus a server app and an own app each. The test passes when:
  1. the export of A holds no id, text or file content of B, and no server app;
  2. that is also so when both run at the same time; the test calls the job's function twice in parallel, since the queue would run them one after the other;
  3. a job that names workspace A and an export of B writes nothing;
  4. an owner of B gets 404 for A's export, and an admin of A gets 403.
- **`WAITING` in `tools/lint/security-tests.ts` loses TEN-03 in slice 1**, in the change that adds this test. `pnpm check` fails otherwise.
- **SEC-01** puts its canaries through an export: sealed tokens, webhook secrets, the shortener's key, token hashes.
- **An export is the easiest way to steal a workspace.** That is why it needs an owner who just confirmed, tells every owner, lives 3 days and is in the audit log twice.
- **Deleting is the easiest way to hurt one.** That is why it waits, tells every owner, and one owner can undo what another started.
- **An injection that can set the acting user** could call `erase_person` for them. It can already change that person's row today, so this adds harm but no new way in. ADR-0107 records it.
- **When the broker of ADR-0095 is there,** revoking tokens and deleting sealed columns go through it. Steps 1 and 2 of the final delete call the same functions as disconnecting does, so they move with it. An erased person's authenticator secret then goes through the daily purge of [ADR-0109](../adr/0109-the-brokers-global-tables.md).

## Slices

`docs/**`, `tools/lint/**` and `identity/auth/**` are closed to factory agents, and each slice needs at least one of them. So there are no TASK files: an interactive session builds each slice as its own PR into `main`. Slice 1 needs no ADR and can start at once. Slices 2 to 4 wait for ADR-0107. Each slice changes the GDPR lines in [Operations](../architecture/11-operations.md), so that they name as built only what is built.

**Slice 1: the export.** Done when:

1. An owner makes, downloads and deletes an export. An admin, a key and an agent can't.
2. TEN-03 passes as described and has left `WAITING`.
3. Every table and column is classified, and adding one without a decision fails a test.
4. Every row of the export table behaves as written, also a kill in the middle of the job.
5. A zip over 4 GiB opens in common tools, and memory stays flat while it is made and downloaded.
6. The page works with `pnpm verify`, in light and dark and at phone width.

**Slice 2: deleting a workspace.** Done when:

1. From the request on, no member, key, agent or reviewer gets in, and no destination is sent, also when the stop job never runs.
2. An undo on day 6 opens the workspace with working channels, series still active, evergreen posts still in the pool on every channel where their own destination wasn't canceled, with the usual 30 days between uses, and feeds paused. Nothing that was missed goes out.
3. After 7 days no table with a `workspace_id` holds a row of it, its files are gone from the disk, another workspace of the same organization is unchanged, and the receipt has the right counts. The test fills every tenant table and fails for one it doesn't know.
4. The last workspace takes its organization with it, with a second receipt.
5. The app role can neither delete a workspace directly, nor date a request back, nor undo after 7 days or without an owner.
6. Every row of the deletion table behaves as written, with the job killed after each step. That includes importing a backup made during a grace period.
7. A person without a workspace gets a page, not an error.
8. The three commands work: `workspace delete`, `workspace undo-deletion`, `deletions list`. After a restore the last one names a workspace that is back, also when it was deleted after the last archive was made. A nightly run with an empty live file leaves the copy as it was. On a new data volume without the live file, `deletions list` names `--file`, also after a new deletion, and with it reads the copy too. An intact server shows no such note, and a refused deletion leaves no line. The same note appears after importing a backup from before slice 2 on a new data volume. A workspace whose undo is newer than the backup is listed as "undone", ahead of the deletions and erasures to repeat. A line cut off by a crash is reported, and the next one stays readable.

**Slice 3: erasing a person.** Done when:

1. After it, no table holds their address, name, IP prefix or a secret of theirs, and audit rows still hold the id. The test searches all text and JSON columns for the values. Not covered are text that people typed, names of channels and review links that other workspaces sent to the same address.
2. The only owner of an open workspace is refused, also when two owners try at once.
3. Their keys, agents and review links stop at once, their votes on open requests are void, their scheduled posts don't go out, and colleagues see why.
4. The same address can make a new account that sees nothing of the old one.
5. Every row of the erasure table behaves as written.

**Slice 4: erasing a reviewer.** Done when:

1. No table of the workspace holds the address or name, also with several links to one address.
2. A published post still shows that a reviewer approved it, and a request that was still open lost that approval, also when the link had expired.
3. The same address in another workspace stays.
4. No other change to a decision or to a link's invitee is possible than before.

## Rollout

- No flag and no new setting. The 3 days, 7 days and 2 hours are constants.
- Each slice updates [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), Operations and [Self-hosting](../guides/self-hosting.md) for what it adds.
- **Going back to an older version** after slice 2: that version ignores a closed workspace in most places and would publish for it only what was scheduled again, since the rest is canceled. Its final delete doesn't run. Operations says to undo or finish deletions first.

## Technology

- **Zip:** [`yazl`](https://www.npmjs.com/package/yazl) 3.3.1, MIT, with one dependency, `buffer-crc32` (MIT). It writes streams and switches to ZIP64 on its own. Checked on npm on 2026-12-23. `archiver` 8.0.0 brings nine dependencies. `client-zip` 2.6.0 has none and can deflate too, but it is made for the browser; it is the fallback if the licence or audit gate refuses `yazl`, whose last release is from November 2024. No zip library is installed today.
- Everything else is there: the job queue, `withTenant`, the local media store, the mailer.

## What comes next

- The legal check on audit rows before the hosted launch. If it says they must stay for a time, only `purge_workspace_audit` and the receipt change, through a new ADR.
- Phase 3 ends the subscription before `delete_workspace` removes the organization.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Do audit rows go with a workspace? | yes ([ADR-0107](../adr/0107-deleting-workspaces-and-erasing-people.md)) | data minimisation; the legal check stays open |
| Does an undo bring scheduled posts back? | no, they stay canceled | a post must not go out on a plan nobody looked at again |
| When are channels disconnected? | after the 7 days | an undo would otherwise need every channel connected again |
| Files before or after the rows? | before | the rows are the only list of the files |
| Are posts of an erased person deleted? | no | they belong to the workspace |
| Can an owner erase another member's account? | no | the person may be in other workspaces. An owner removes them from theirs (ADR-0106) |
| Is the zip encrypted? | no | media lie on the same disk as plain files, and a password would have to be shown and kept. It lives 3 days |

## Open questions

- **Who hands over a workspace after a restore** when its restored only owner was erased and can't be reached? ADR-0106 lets only an owner make an owner. An operator command would solve it and needs a decision with the build of ADR-0106. Until then the erasure of that person waits.

Nothing else. [ADR-0107](../adr/0107-deleting-workspaces-and-erasing-people.md) settles what slices 2 to 4 needed.
