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
- **Went out:** a destination's frozen revision holds the medium in a part that is live. The main part is live once the destination has a `published_at`, also when a person marked it published; a later part is live when its row in `destination_items` is `confirmed`. A post can have variants with different media, so this is asked for each medium, never for the post. It is read from the frozen revision, because nothing fills `destination_media` today.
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
| Say whether a key's earlier copies still count after a restore | owner or admin, session only | confirming within the last 10 minutes to say yes |

### When a video is due

All of these hold:

1. It is a `ready` video that isn't deleted, kept, damaged or already cleared, and its thumbnail was just read in full with the SHA-256 its row names.
2. This video itself went out in at least one post; a deleted post counts here too. Every post that uses it and isn't deleted is settled, or has destinations and all of them are canceled.
3. No post that uses it and isn't deleted is `active` in the evergreen pool or belongs to a series that is `active` or `paused`.
4. Nothing else is still working with it, such as an import that hasn't ended.
5. The chosen days have passed since `free_since`, and since the last `published_at` of the posts it went out in.
6. The workspace has the setting on, it last changed at least 24 hours ago, and it isn't waiting for a confirmation after a restore.
7. If a cold copy is required, a copy of this file was confirmed and still counts: it isn't withdrawn, and no restore holds it.
8. Publishing isn't paused.

**A deleted post needs nothing.** Deleting one only sets `deleted_at`; its media, its destinations and its evergreen mark stay as they are, and nobody can open it to change them. So for points 2 and 3 none of that holds a video back. That the video went out in it stays true.

**`free_since` is the one clock.** Only the daily task sets it: to now, on a video that is free and has none. It also empties it on one that isn't free, in case something was missed. So nobody has to remember every event that can free a video, such as an evergreen post that leaves the pool by itself. The events that empty it are in the next table and nowhere else.

### What changes whether a video is due

This is the one list. Every event in it takes its lock before it changes anything, and the clearing holds the settings row and the video's row while it decides, so whoever comes second sees what the first one did.

| Event | Lock | The wait |
| --- | --- | --- |
| Something starts to use the video: saving a draft or copying a post with it, scheduling, asking for approval, sending again, returning a destination to draft, marking a post evergreen, starting or resuming a series | the video's row | starts again |
| "Keep", or taking it back | the video's row | starts again |
| The file is uploaded again | its storage key, then the video's row | starts again |
| Clearing is turned on, or confirmed after a restore | the workspace's row in `workspace_media_settings`, `FOR UPDATE` | starts again for every video of the workspace |
| Clearing is turned off | the same row | nothing is cleared, and turning it on again starts every wait again |
| The days change, a cold copy is required or no longer required | the same row | goes on; nothing is cleared for 24 hours |
| "Don't count these copies" | the same row | goes on; a video without another copy waits for one |
| A restore is marked | the same row | clearing stops until it is confirmed, and every copy made before stops counting |
| Someone says whether a key's copies from before the restore count | the same row | goes on |

The locks are always taken in this order: the settings row, the storage key, the video's row; several videos by id. A pause of the whole instance has no lock, because the app may only read `instance_state`. It stops the clearing before the next video, and each video has transactions of its own.

### The job

- A daily task walks `sweep_workspaces` and skips closed workspaces (PRD-012), so undoing a deletion finds everything as it was. Inside `withTenant()` it finishes what was begun, and looks for candidates only where the setting is on. It needs no new cross-tenant function.
- **Two steps, so a crash loses nothing.** The first transaction locks the settings row `FOR SHARE` and the video's row `FOR UPDATE`, checks all the points again in new statements, sets `original_purged_at` and writes `media.cleared` to the audit log. Whoever wants to change the setting or withdraw a copy meanwhile waits for it, and the numbers in their answer include that video. A second transaction takes the storage-key lock that uploads take too, reads the row again, and removes the file only if the row is still cleared and the thumbnail still opens; then it sets `original_removed_at`. If the thumbnail doesn't open any more, it empties `original_purged_at` instead and writes `media.clearing_undone`, so the video can be used again. The next run finishes every cleared video without `original_removed_at`, whether the setting is still on or not.
- **Uploading again empties** `original_purged_at`, `original_removed_at`, `damaged_at` and `free_since` under the same lock, and makes sure a good file is there: one that opens and has the SHA-256 its row names. Today the store keeps any file that already lies at that place; from slice 1 on it replaces one that doesn't match, through a temporary file and a rename.
- **The module from [One place that knows](#one-place-that-knows)** takes the lock on the video's row and empties `free_since` for every use in [the list](#what-changes-whether-a-video-is-due), so no caller can forget one.

### Every outcome

| While a video is due | Result |
| --- | --- |
| Nothing else happens | Cleared; thumbnail, posts and links stay |
| Someone saves a draft with it first | Not cleared; the draft holds it back |
| It is cleared first, then a draft that didn't have it is saved | 422 `media_cleared`; the composer keeps the text and asks for the video again |
| Someone presses "Keep" first | Not cleared |
| "Keep" arrives after the clearing | 409 `media_cleared` |
| The setting is turned off or changed while the job runs | Whoever has the settings row first wins. The change first: nothing more is cleared. The clearing first: that one video is cleared, and the answer to the change shows it |
| The only confirmed copy is withdrawn while the job runs | The same: withdrawn first, the video stays; cleared first, the answer shows it |
| The video belongs to a variant whose destinations were all canceled, and the post's other variant went out | Not cleared, however long it lies there, because this video never went out |
| The thumbnail is missing, or doesn't open or match its hash | Not cleared; the settings page lists it with that reason. Found only in the second step, the clearing is taken back and the video can be used as before |
| The server stops after the first step | The next run removes the file, also when the setting was turned off in between |
| The file can't be deleted | It is logged and tried again on the next run; the video already counts as cleared |
| The same video is uploaded again, also between the two steps | The original is back or stays, and the wait starts again in full |
| It is posted once more, and that is settled before the next daily run | Not cleared; the wait starts again in full |
| An evergreen post leaves the pool, or a series ends | The wait starts at the next daily run |
| Its only post that isn't settled is deleted, also one with an active evergreen mark | That post doesn't hold it back any more; the wait starts at the next daily run |
| Every post it went out in is deleted | It can be cleared like any other. Deleted posts aren't copied, so if a copy is required and there is none, it waits, and a person can delete it from the library |
| A person deletes it from the library | Refused while a post that isn't deleted uses it (409 `media_in_use`). Today deleted posts count there too, so such a file could never go; slice 1 changes that. 30 days later the clean-up removes what deleted posts still have of it in `item_media`, then the row, the original and the thumbnail |
| A backup is restored | Clearing waits until an owner or admin confirms it on the settings page, and then every wait starts again |
| A copy was withdrawn after that backup was made | The backup doesn't know that, so after a restore no copy from before counts until a person says so for its key. The page that confirms clearing shows how many are open |
| Only the database is restored, so videos cleared since look stored | The first daily run after a restore looks for every original and sets `damaged_at` where there is none. Scheduling such a video is refused with `media_damaged`, and uploading it again repairs it |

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

`sweep_media_gc` keeps its name and result ([ADR-0056](../adr/0056-least-privilege-global-tables-third-revision.md) allows ids only). [ADR-0123](../adr/0123-published-videos-can-be-cleared.md) amends which rows it returns: a migration drops its condition `original_purged_at IS NULL`, so that a deleted, cleared video is cleaned up like any other, with a matching index. Clearing is a task of its own and isn't one more case in that job.

Uploading an image again while its row is live must reset `original_purged_at` as a video does, and both check the file that is already there. That is one rule for both.

**Whether a post uses a medium** is one question too, and a deleted post doesn't. The library, its clean-up and the clearing all ask it there. A `damaged_at` on the row means that the original is missing or isn't the file its hash names; the module treats it as not available. The daily task looks at such files again and empties the mark once the file is there and matches, so a disk that was missing for a day marks nothing for good.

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
- `instance_state` keeps the fingerprint of each media key version, an HMAC of a fixed text. The app stores the first one through `record_media_key`. The app and the broker compare it at start and stop on a difference, with a message that names the file to bring back. The backup's manifest names every key version its files need, with the fingerprint, so `kronaut import` refuses before it restores anything when one is missing or different, as it does for KEKs.
- **The media server has no database.** The app writes a small state file into the media folder at each start and when the change-over ends: the fingerprints, and whether plain files are refused, authenticated with the media key. Without a valid one the media server serves nothing and says why in its log.
- A new key version is used for new files. The background job that encrypts old files also moves files from an older key.
- **An old key version stays until nothing needs it: no stored file, and no backup that is kept anywhere.** When the last file has left a version, `record_media_encrypted` stores that moment. Every archive that was started before it may need the old key, and with the default rotation the last one goes about 5 weeks later. `kronaut media keys` lists each version with what still needs it: the number of files, and the archives in the backup folder from before that moment. It reminds of copies kept elsewhere, which Kronaut can't see. No command removes a version, and the guide says to keep old ones in the safe copy of the secrets for as long as any old backup exists.
- The app and the broker don't start while a stored file needs a version that isn't there. When only a kept archive needs it, they start, and the system page warns.
- `kronaut media open <folder> --out <folder>` turns the encrypted files of an unpacked backup into plain ones, for manual recovery.

### Every outcome of the change-over

| Event | Result |
| --- | --- |
| Update with existing plain files | They are read as before. For one after another the job compares the plain file with the SHA-256 in its row, writes the encrypted file beside it, opens that one and compares again, and only then renames it over the plain one |
| A plain file doesn't match its row | It isn't encrypted, so a damaged file never looks like a good one. It stays where it is, `damaged_at` is set, and the system page lists it. Uploading it again repairs it |
| Parts of an upload and finished exports, which have no such row | They aren't touched and are read as plain files. They are gone after 24 hours and 3 days, and the change-over doesn't end before that |
| The server stops in the middle | The temporary file is removed; the old one is still whole |
| All files are done, apart from those listed as damaged | `record_media_encrypted` stores it, the state file says so too, and a plain file is refused from then on |
| A new key version is added | New files use it, and the job moves the old ones. The old version stays, as above |
| An old version is removed while a kept archive needs it | The app starts, the system page warns, and an import of that archive refuses until the version is back |
| A backup from before the new version is restored | It needs the old version. The import clears the record, and the job moves the files again |
| Not enough disk space for a temporary file | The job waits and the system page says so |
| A backup with plain files is restored later | The import clears that record, and the job runs again |
| Going back to an older version | Not possible once a file is encrypted. The release notes say so, and the update steps make a backup first |
| A file doesn't open | 404 for a viewer; a publish ends before anything is sent, with `media_damaged`; `damaged_at` is set, and the system page lists such files |

## Cold storage

### The two routes

| Route | Scope | What it does |
| --- | --- | --- |
| `GET /v1/workspaces/:workspaceId/cold-copies/posts` | `media:copy` | Settled posts that aren't deleted and that this key hasn't completed, oldest first, 20 at a time with a cursor. For each destination that went out: ids, times, network, the text as sent, the link and its media; for each medium that [went out](#terms) its id, kind, type, size, position and a download link for 6 hours. A cleared video is marked `cleared`, and a file that is missing or doesn't open `unavailable`. With `?outstanding=true`: the completed posts for which this key still lacks such a file. `everyDays`, from 1 to 90, is required: the days between the program's runs, which the server stores with the time, as it stores when a key was last used. Each answer also says how many posts this key has completed |
| `POST /v1/workspaces/:workspaceId/cold-copies/confirmations` | `media:copy` | One post with the SHA-256 of each file saved, or, for a completed post, of the files that were outstanding. 200, or 409 `copy_mismatch` naming the files that differ |

- Neither answer names the expected hash. The media API shows it to a key with `media:read`, so it guards against a faulty program, not against someone who holds two keys. `media:copy` can't be combined with another scope, in the form, in the route and by a database CHECK.
- Each key has its own progress. A new computer gets a new key and fetches everything that is still there.
- One confirmed copy by any key that was live at the time is enough for clearing. A medium that never went out isn't listed, so it is neither copied nor cleared. A revoked key's confirmed copies keep counting, unless an owner or admin presses "Don't count these copies" when revoking it.
- **After a restore every earlier copy is held,** also those of revoked keys, because a backup doesn't know what was withdrawn or revoked later. Confirming a paused key ([ADR-0111](../adr/0111-agents-wait-after-a-restore.md)) asks "Do the copies it made before still count?", and the page of copies asks the same for keys that are revoked or expired. Yes releases them. No withdraws them; if the key goes on, their posts are listed for it again, and the program reads the files back from the disk and confirms them anew. Without an answer they don't count, and the videos wait.

### The program

- Runs on Windows, macOS and Linux with Node, as a package in this repository, `apps/copy`. Setting it up asks for the server's address, the key, the folder and the days between runs, 1 to 90. For a server behind Cloudflare Access it also takes a service token, as [connecting an agent](../guides/connect-an-agent.md) does.
- **Each run has two parts:** first the new posts, then the outstanding files. So a file that can't be read never holds up newer posts, and it is fetched as soon as it can be read again.
- It registers itself with the system's own scheduler, checks once a day whether a run is due, and so catches up after the computer was off.
- **Folders:** `2026/2026-12-30_<post id>/` with `post.txt`, `post.json` and `1.mp4`, `2.jpg` in order. No name contains text from a post.
- **Saving a file:** download to a temporary name, stop above the announced size, check the type by its content, flush it to the disk and rename it. Then read it back from the disk, compute the hash, and confirm only when every file of the post is in place. After a 409, a file written in this run is deleted and fetched again on the next one. A file from an earlier run is never deleted, whatever the server says: the program keeps it under another name, fetches it anew and warns. The server can't make it lose a copy that way.
- **Its own count:** when the server says that this key completed more posts than the folder holds, the program warns, because someone else may be using the key.
- It never follows a link inside its folder, never overwrites, and stops with a clear message when the disk is missing or full. A missing disk never makes it start a new folder: a marker file in the folder shows it is the right one.
- The key lies in a file only that user can read.

### When copying stops

- **What counts is a finished copy, not a run.** A program that starts on time but can't save anything, because the disk is full or every file differs, has stopped copying too.
- Owners and admins get one notification, in the app and by mail, when a post has waited for a key's copy for twice the days between its runs, and at least 3 days, and that key completed no post in that time. A post waits from the moment it is settled, but not from before the key was made or confirmed after a restore. If a copy is required and there is no key, the time is 7 days. One more notification comes when a post is completed again.
- The notification says when the program last asked and how many posts wait.
- One post that can't be completed while others are doesn't send a mail. Settings → Storage lists it with the reason.
- Videos wait as long as it takes. Settings → Storage shows how many wait for a copy and their size.

### The history of copies

Settings → Storage has a page "Copies" for owners and admins: each confirmed post, newest first, with the time, the key's name, whether that key was revoked, whether the copy counts, is held after a restore or was withdrawn, and its files, those still outstanding marked. It can be narrowed to one key. That is where someone sees a confirmation they can't explain, and from there they revoke the key and choose "Don't count these copies".

### Every outcome of a confirmation

| Event | Result |
| --- | --- |
| All hashes match | Recorded with time and key; the post leaves that key's list |
| One differs or is missing | 409, nothing is recorded, the program fetches those files again and keeps any older file beside the new one. The server then checks its own file once against its row. If that one is damaged, it sets `damaged_at`, and the file is `unavailable` from then on instead of failing on every run |
| The program lists posts on every run but confirms none | The notification above, although it runs |
| A file is `unavailable` on the server | The post completes without it, and the file is stored as outstanding for this key. It doesn't count as copied, so its video isn't cleared, and Settings → Storage lists it |
| An outstanding file can be read again | The next run fetches and confirms it. From then on it counts as copied |
| An outstanding file still can't be read, or was cleared meanwhile | It stays outstanding; a cleared one leaves the list |
| The computer stops or the disk is unplugged before the confirmation | Nothing is recorded; the next run finds what is there, reads it back and fetches the rest |
| The answer is lost | The program sends the same confirmation again and gets 200 |
| The video was cleared between list and download | Its download fails; the next list marks it as cleared, and the copy completes without it |
| The post was deleted meanwhile | 404; the program keeps what it has and moves on |
| The key is revoked or paused | 401 or 403; the program stops with a message and tries again on its next run |

## Data

One migration per slice; the numbers are given at build time. Every new table and column is entered in the workspace export's lists.

- **`workspace_media_settings`:** `workspace_id`, `clear_after_days` (1 to 365, null means off), `changed_at`, `paused_at` (set by `instance_mark_restored()`, as for keys and webhooks), `require_cold_copy`.
- **`media_assets`:** `kept_at`, `free_since`, `original_removed_at`, `damaged_at`; `original_purged_at` exists.
- **`cold_copies`:** workspace, grant, post, asset, `sha256`, `confirmed_at`, `withdrawn_at`, `withdrawn_by`, `held_at` (set by `instance_mark_restored()`, emptied by a person's yes); **`cold_copy_posts`:** workspace, grant, post, `completed_at`; and **`cold_copy_outstanding`:** workspace, grant, post, asset, `since`. The first two only get inserts, and "Don't count these copies" marks a key's copies as withdrawn with time and person, so the history stays.
- **`access_grants`:** `media:copy` in the allowlist of scopes, and the CHECK that it stands alone; `copy_every_days`, `copy_last_run_at`, and `copy_stopped_at`, when the notification was sent.
- **`instance_state`:** the media key fingerprints and, for each version, when all files had reached it, written only through the entry points of ADR-0124, and when publishing was last released, written by `instance_release()`.

## Slices

Each is its own PR and stays inside the two review rounds. They go in this order.

**Slice 1: one place that knows, and the download.** The module, the structure test, the `sweep_media_gc` migration, one answer to whether a post uses a medium, one rule for uploading again, `original` in the API, "Download" on the post page and in the library. Done when a test sets `original_purged_at` by hand and every row of [Using a cleared video](#using-a-cleared-video) holds, a download link can't be made from a normal media link by changing it, a medium that only deleted posts use can be deleted and is gone after 30 days, and uploading a file again replaces a damaged one.

**Slice 2: clearing.** The setting, the daily task, "Keep", the page, the export. Done when every row of [Every outcome](#every-outcome) about clearing without a copy has a test, one with two variants of which only one went out, one with a thumbnail that exists but doesn't open, and one with a deleted post that is still marked evergreen; and when every row of [the list of events](#what-changes-whether-a-video-is-due) that exists by then has two database tests with two open transactions, one for each side coming first.

**Slice 3: encrypted files.** The store, the key, the backup and import, the background job, the check for files nobody owns. Done when every row of the change-over table has a test, seeking in a video works in the browser, a file with one changed byte is neither shown nor sent, a plain file that was damaged before the change-over isn't encrypted and is listed, and a backup made before a new key version is restored with the old version there and refused without it.

**Slice 4: the converter's container.** Done when the compose lint holds what it may reach, all video tests pass through it, a result that is a link or is swapped after the check is refused, and a conversion that is killed leaves no plain file behind after the clean-up.

**Slice 5: the server side of cold storage.** The scope, the two routes, the settings, the notice, the history of copies, "Only after a cold copy". Done when a key with `media:copy` gets 403 on every other route; a video without a confirmed copy is never cleared, however many days pass; withdrawing the only copy and clearing the video are tested against each other, each side coming first; a file that was `unavailable` is fetched and counts once it can be read again; after a restore from before a withdrawal that copy doesn't count until a person says yes; a program that lists posts but completes none brings the notification; and the history shows each confirmation with its time, key and files, also after a withdrawal.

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
