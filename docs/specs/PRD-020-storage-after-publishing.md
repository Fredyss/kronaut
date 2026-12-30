# PRD-020: Storage after publishing

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-30

## Goal

This builds [ADR-0123](../adr/0123-published-videos-can-be-cleared.md), [ADR-0124](../adr/0124-stored-media-files-are-encrypted.md) and [ADR-0125](../adr/0125-a-program-copies-published-posts-to-the-customers-disk.md).

Today every video stays on the server for good, readable by whoever copies the media folder, and the nightly backups hold it up to 11 more times.

After this PRD:

- an owner or admin lets Kronaut clear published videos after a number of days they choose, and any member can download a video before that;
- the media files on the server open only with the media key;
- a customer has every published post on a disk of their own, and a video is cleared only once it is there, if they want that.

## Scope

**In:** clearing videos, keeping single ones, downloading, the settings page; encrypting stored media, the converter's own container; the copy program, its key and its two routes.

**Out (non-goals):**

- Clearing images.
- Getting a video back from a network.
- Copying to S3 or other online storage. It needs a stored password, so it goes through the broker, later.
- Encrypting the database. The guide recommends an encrypted disk.
- Restoring a workspace from a cold copy.

## Before the build

| What | Why |
| --- | --- |
| Workspace deletion (PRD-012, slice 2) on `main` | It changes the media clean-up, the sweeps and the walk over workspaces that slice 2 builds on |
| PRD-010 slice 4 on `main` before slice 3 here | It moves uploading files to networks into the broker, which then reads the encrypted store |
| The three ADRs accepted | They fix when a file is deleted, what the files look like, and what the new key may do |

## Terms

The [Glossary](../../GLOSSARY.md) has **original**, **cleared video**, **kept video**, **cold storage**, **copy program** and **media key**. Here also:

- **Settled post:** every destination is `published` or `canceled`, and at least one has a `published_at`. So no reply, first comment or check is still open. A live post whose waiting comment was canceled counts too: its destination is `canceled` and keeps its `published_at`.
- **Free:** nothing needs the original any more; points 1 to 4 [below](#when-a-video-is-due) hold.
- **Due:** a video ADR-0123 allows to be cleared now.

## Clearing a video

### Who may do what

| Action | Who | Also needs |
| --- | --- | --- |
| Turn clearing on or off, set the days, require a cold copy | owner or admin (`settings:write`), session only | confirming within the last 10 minutes to turn it on, shorten the days or stop requiring a copy |
| See the setting, what it will clear and what is held back | owner or admin | nothing |
| Download an original | whoever has `media:read` | nothing |
| Mark "Keep" | whoever has `media:write` | nothing |
| Take "Keep" back | whoever has `media:write`, session only | nothing |
| Confirm clearing after a restore | owner or admin, session only | confirming within the last 10 minutes |

### When a video is due

All of these hold:

1. It is a `ready` video that isn't deleted, kept or already cleared, and its thumbnail exists in the store.
2. At least one post that uses it is settled. Every other post that uses it is settled or deleted, or has destinations and all of them are canceled.
3. None of those posts is `active` in the evergreen pool or belongs to a series that is `active` or `paused`.
4. Nothing else is still working with it, such as an import that hasn't ended.
5. The chosen days have passed since `free_since`, and since the last `published_at` of those posts.
6. The workspace has the setting on, it last changed at least 24 hours ago, and it isn't waiting for a confirmation after a restore.
7. If a cold copy is required, a copy of this file was confirmed.
8. Publishing isn't paused.

**`free_since` is the one clock.** Whatever starts to use a video empties it in the same transaction, and so do "Keep", uploading the file again, turning the setting on and confirming after a restore. Only the daily task sets it: to now, on a video that is free and has none. It also empties it on one that isn't free, in case something was missed. So nobody has to remember every event that can free a video, such as an evergreen post that leaves the pool by itself, and a use between two runs still starts the wait again.

### The job

- A daily task walks `sweep_workspaces`, skips workspaces without the setting, and finds candidates inside `withTenant()`. It needs no new cross-tenant function.
- **Two steps, so a crash loses nothing.** The first transaction locks the asset `FOR UPDATE`, checks all the points again, sets `original_purged_at` and writes `media.cleared` to the audit log. A second transaction takes the storage-key lock that uploads take too, reads the row again, and removes the file only if the row is still cleared; then it sets `original_removed_at`. The next run picks up every cleared video without `original_removed_at`.
- **Uploading again empties** `original_purged_at`, `original_removed_at` and `free_since` under the same lock, and makes sure the file is there.
- **Whatever starts to use a video locks its row first and empties `free_since`:** saving a draft, copying a post, scheduling, asking for approval, marking a post evergreen, starting or resuming a series. The one that comes second sees what the first one did. The module from [One place that knows](#one-place-that-knows) does both, so no caller can forget one.

### Every outcome

| While a video is due | Result |
| --- | --- |
| Nothing else happens | Cleared; thumbnail, posts and links stay |
| Someone saves a draft with it first | Not cleared; the draft holds it back |
| It is cleared first, then a draft that didn't have it is saved | 422 `media_cleared`; the composer keeps the text and asks for the video again |
| Someone presses "Keep" first | Not cleared |
| "Keep" arrives after the clearing | 409 `media_cleared` |
| The setting is turned off or changed while the job runs | The check under the lock sees it; nothing more is cleared |
| The server stops after the first step | The next run removes the file |
| The file can't be deleted | It is logged and tried again on the next run; the video already counts as cleared |
| The same video is uploaded again, also between the two steps | The original is back or stays, and the wait starts again in full |
| It is posted once more, and that is settled before the next daily run | Not cleared; the wait starts again in full |
| An evergreen post leaves the pool, or a series ends | The wait starts at the next daily run |
| A person deletes it from the library | Refused while a post uses it (409 `media_in_use`), as today. Once none does, the normal 30 days apply, and then the row and the thumbnail go too |
| A backup is restored | Clearing waits until an owner or admin confirms it on the settings page, and then every wait starts again |

### Using a cleared video

| Where | What happens |
| --- | --- |
| Post page, calendar, media library, review link | The thumbnail with "Video deleted after publishing" and, where there is one, the link to the post on the network |
| Copying a post, saving a draft that already has it | Works. The composer shows the thumbnail and asks for the video again |
| Adding it to a post that doesn't have it | Not offered in the picker; over the API 422 `media_cleared` |
| Scheduling, asking for approval, marking evergreen, starting a series | 422 `preflight_failed` with `media_cleared` at that medium |
| Workspace export | The thumbnail goes in, and the manifest lists the video under `cleared`, not under `missing` |
| API and MCP | A media asset gains `original`: `stored` or `cleared`, and `clearsOn`, a date or null |

### What people see

- **Settings → Storage:** the switch, the days, "Only after a cold copy", how much space videos take, how many would be cleared and how much space that frees, and the videos that are held back with the reason. Turning it on shows those numbers first.
- **Post page and library:** "The video file will be deleted on 12 January", with "Keep" and "Download".
- **No mail for each video.** The date is visible beforehand, and the audit log records each clearing.

## One place that knows

Seven places decide today whether an original can be used, and three of them don't look at `original_purged_at`. Nothing sets it yet, so nothing is broken. Slice 1 replaces them with one module in `records/`, `original-availability`, with one question for reading and one that locks for use. A structure test refuses `original_purged_at` anywhere else in production code, apart from the clearing itself, the upload and the export.

`sweep_media_gc` keeps its name and result ([ADR-0056](../adr/0056-least-privilege-global-tables-third-revision.md) allows ids only). A migration drops its condition `original_purged_at IS NULL`, so that a deleted, cleared video is cleaned up like any other, with a matching index. Clearing is a task of its own and isn't one more case in that job.

Uploading an image again while its row is live must reset `original_purged_at` as a video does. That is one rule for both.

## Encrypted files

### The format

- A header with a format version, the media key's version and a random 32-byte salt.
- The file key is `HKDF-SHA256(media key, salt, "kronaut/media-file/v1" ‖ name)`. The name says what the file is: `object:<storage key>`, `part:<staging key>:<number>` or `export:<export id>`. So two parts of one upload can't be swapped. The header is authenticated with every part.
- Parts of 64 KiB plain text, each sealed with AES-256-GCM. The nonce is the part's number and a mark for the last one. The key is new for every file, so no nonce repeats under one key.
- **The size isn't in the header,** because a workspace export is written before its size is known. It follows from the length of the file. Opening a file first checks its last part, so a shortened one fails at once and not in the middle of a stream.
- The store returns the plain size and the plain SHA-256, as today.

### One door

- `packages/media` alone reads and writes stored files. It gains `list()`, which the backup uses instead of walking the folders, and a place for the parts of an upload, which hands out one joined, plain stream.
- **A check for files nobody owns:** once a week it asks `unowned_media_keys` about every stored file older than 7 days. One that no row names is asked about again under the storage-key lock and then removed. It stays off for 7 days after a release, and an error ends the run without removing more.

### The converter

- A container of its own from the same image, `--role=converter`: no secrets, no database, no network, a memory limit, and one working volume that only it and the app mount.
- The app writes the plain source there and asks over a Unix socket. The converter does all that opens a video: it reads its facts, converts it, reads the facts of the result and makes the thumbnail. The app opens each result once, without following links, and takes only a regular file of the expected size with the right first bytes. It encrypts through that same open file, so nothing can be put in its place after the check. It never reads the video itself, sends the thumbnail through the normal image step, and then empties the folder. A folder older than an hour without a job is removed at start and by the clean-up.
- The stack gains one container. Slice 4 measures its idle memory.

### The key

- `init-secrets.sh` makes `media_key_1` when it is missing, like the other secrets. A new key in place of a lost one is caught by the server, not by the script.
- `instance_state` keeps the fingerprint of each media key version, an HMAC of a fixed text. The app stores the first one through `record_media_key`. The app and the broker compare it at start and stop on a difference, with a message that names the file to bring back. The backup's manifest holds it too, so `kronaut import` checks it before it restores anything.
- **The media server has no database.** The app writes a small state file into the media folder at each start and when the change-over ends: the fingerprints, and whether plain files are refused, authenticated with the media key. Without a valid one the media server serves nothing and says why in its log.
- A new key version is used for new files. The background job that encrypts old files also moves files from an older key.
- `kronaut media open <folder> --out <folder>` turns the encrypted files of an unpacked backup into plain ones, for manual recovery.

### Every outcome of the change-over

| Event | Result |
| --- | --- |
| Update with existing plain files | They are read as before; the job encrypts one after another through a temporary file and an atomic rename |
| The server stops in the middle | The temporary file is removed; the old one is still whole |
| All files are done | `record_media_encrypted` stores it, the state file says so too, and a plain file is refused from then on |
| Not enough disk space for a temporary file | The job waits and the system page says so |
| A backup with plain files is restored later | The import clears that record, and the job runs again |
| Going back to an older version | Not possible once a file is encrypted. The release notes say so, and the update steps make a backup first |
| A file doesn't open | 404 for a viewer; a publish ends before anything is sent, with `media_damaged`; the system page counts such files |

## Cold storage

### The two routes

| Route | Scope | What it does |
| --- | --- | --- |
| `GET /v1/workspaces/:workspaceId/cold-copies/posts` | `media:copy` | Settled posts this key hasn't completed, oldest first, 20 at a time with a cursor: ids, times, network, text as sent, links, and for each medium its id, kind, type, size, position and a download link for 6 hours. A cleared video is marked `cleared`, and a file that is missing or doesn't open `unavailable`. Each answer also says how many posts this key has completed |
| `POST /v1/workspaces/:workspaceId/cold-copies/confirmations` | `media:copy` | One post with the SHA-256 of each file saved. 200, or 409 `copy_mismatch` naming the files that differ |

- Neither answer names the expected hash. The media API shows it to a key with `media:read`, so it guards against a faulty program, not against someone who holds two keys. `media:copy` can't be combined with another scope, in the form, in the route and by a database CHECK.
- Each key has its own progress. A new computer gets a new key and fetches everything that is still there.
- One confirmed copy by any key that was live at the time is enough for clearing. A revoked key's confirmed copies keep counting, unless an owner or admin presses "Don't count these copies" when revoking it.

### The program

- Runs on Windows, macOS and Linux with Node, as a package in this repository, `apps/copy`. Setting it up asks for the server's address, the key, the folder and the days between runs, 1 to 90. For a server behind Cloudflare Access it also takes a service token, as [connecting an agent](../guides/connect-an-agent.md) does.
- It registers itself with the system's own scheduler, checks once a day whether a run is due, and so catches up after the computer was off.
- **Folders:** `2026/2026-12-30_<post id>/` with `post.txt`, `post.json` and `1.mp4`, `2.jpg` in order. No name contains text from a post.
- **Saving a file:** download to a temporary name, stop above the announced size, check the type by its content, flush it to the disk and rename it. Then read it back from the disk, compute the hash, and confirm only when every file of the post is in place. After a 409, a file written in this run is deleted and fetched again on the next one. A file from an earlier run is never deleted, whatever the server says: the program keeps it under another name, fetches it anew and warns. The server can't make it lose a copy that way.
- **Its own count:** when the server says that this key completed more posts than the folder holds, the program warns, because someone else may be using the key.
- It never follows a link inside its folder, never overwrites, and stops with a clear message when the disk is missing or full. A missing disk never makes it start a new folder: a marker file in the folder shows it is the right one.
- The key lies in a file only that user can read.

### When copying stops

- The program tells the server its days between runs. When twice that time, and at least 3 days, pass without a run, owners and admins get one notification, in the app and by mail, and one more when it runs again.
- Videos wait as long as it takes. Settings → Storage shows how many wait for a copy and their size.

### Every outcome of a confirmation

| Event | Result |
| --- | --- |
| All hashes match | Recorded with time and key; the post leaves that key's list |
| One differs or is missing | 409, nothing is recorded, the program fetches those files again and keeps any older file beside the new one |
| A file is `unavailable` on the server | The post completes without it. It never counts as copied, so its video is never cleared, and Settings → Storage lists it |
| The computer stops or the disk is unplugged before the confirmation | Nothing is recorded; the next run finds what is there, reads it back and fetches the rest |
| The answer is lost | The program sends the same confirmation again and gets 200 |
| The video was cleared between list and download | Its download fails; the next list marks it as cleared, and the copy completes without it |
| The post was deleted meanwhile | 404; the program keeps what it has and moves on |
| The key is revoked or paused | 401 or 403; the program stops with a message and tries again on its next run |

## Data

One migration per slice; the numbers are given at build time. Every new table and column is entered in the workspace export's lists.

- **`workspace_media_settings`:** `workspace_id`, `clear_after_days` (1 to 365, null means off), `changed_at`, `paused_at` (set by `instance_mark_restored()`, as for keys and webhooks), `require_cold_copy`.
- **`media_assets`:** `kept_at`, `free_since`, `original_removed_at`; `original_purged_at` exists.
- **`cold_copies`:** workspace, grant, post, asset, `sha256`, `confirmed_at`; and **`cold_copy_posts`:** workspace, grant, post, `completed_at`. Only inserts, and deletes for "Don't count these copies".
- **`access_grants`:** `media:copy` in the allowlist of scopes, and the CHECK that it stands alone; `copy_every_days` and `copy_last_run_at`.
- **`instance_state`:** the media key fingerprints and when all files were encrypted, written only through the entry points of ADR-0124, and when publishing was last released, written by `instance_release()`.

## Slices

Each is its own PR and stays inside the two review rounds. They go in this order.

**Slice 1: one place that knows, and the download.** The module, the structure test, the `sweep_media_gc` migration, one rule for uploading again, `original` in the API, "Download" on the post page and in the library. Done when a test sets `original_purged_at` by hand and every row of [Using a cleared video](#using-a-cleared-video) holds, and a download link can't be made from a normal media link by changing it.

**Slice 2: clearing.** The setting, the daily task, "Keep", the page, the export. Done when every row of [Every outcome](#every-outcome) has a test, two of them with the other side holding the lock.

**Slice 3: encrypted files.** The store, the key, the backup and import, the background job, the check for files nobody owns. Done when every row of the change-over table has a test, seeking in a video works in the browser, and a file with one changed byte is neither shown nor sent.

**Slice 4: the converter's container.** Done when the compose lint holds what it may reach, all video tests pass through it, a result that is a link or is swapped after the check is refused, and a conversion that is killed leaves no plain file behind after the clean-up.

**Slice 5: the server side of cold storage.** The scope, the two routes, the settings, the notice, "Only after a cold copy". Done when a key with `media:copy` gets 403 on every other route, and a video without a confirmed copy is never cleared, however many days pass.

**Slice 6: the copy program.** With its guide in en, sk and cs. Done when it passes against a test server that sends wrong sizes, types, hashes, names and endless answers and refuses copies that are already there, without losing one of them, and when it has run for a week on Windows, macOS and Linux with a disk that was unplugged in between.

Slices 1 and 2 free the space, so they don't wait for the rest.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| When is a post "out on all channels"? | once it is settled; a canceled destination doesn't hold the video back | nothing will be sent for it any more |
| Does a failed destination hold it back? | yes, until someone retries or cancels it | "Send again" needs the file |
| Does shortening the days clear at once? | after 24 hours at the earliest | a wrong number can be corrected |
| Is each clearing audited? | yes, one row for each video | someone will ask where a file went |
| Is the workspace export encrypted now? | on the server yes, like other files; the download is a plain zip | this replaces the row in PRD-012 |
| Is a file on the customer's disk checked again later? | no | the program would have to read terabytes; the guide says to keep a second copy |
| Is Node needed on the customer's computer? | yes, at first | installers that Windows and macOS trust need paid certificates |

## Rollout

- Every slice is off or invisible until someone turns it on, apart from slice 3.
- Slice 3 changes files for good. Its release notes say: make a backup, copy `media_key_1` into the safe copy of the secrets, then update.

## Open questions

- **The program's name and where it is published.** It doesn't block slices 1 to 5.
