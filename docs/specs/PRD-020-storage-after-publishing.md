# PRD-020: Storage after publishing

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-30

## Goal

This builds [ADR-0123](../adr/0123-published-videos-can-be-cleared.md), [ADR-0124](../adr/0124-stored-media-files-are-encrypted.md) and [ADR-0125](../adr/0125-a-program-copies-published-posts-to-the-customers-disk.md).

Today every video stays on the server for good, readable by whoever copies the media folder, and the backups hold one more copy of it.

After this PRD:

- an owner or admin lets Kronaut clear published videos after a number of days they choose, and any member can download a video before that;
- the media files on the server open only with the media key;
- a customer has every [settled](#terms) post on a disk of their own, and a video is cleared only once it is there, if they want that.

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
| PRD-010 slice 4 on `main` before slice 3 here | It moves uploading files to networks into the broker, which then reads the encrypted store |
| The three ADRs accepted | They fix when a file is deleted, what the files look like, and what the new key may do |

Workspace deletion (#441), which slice 2 builds on, is on `main`, and so is erasing deleted posts (#518). That lets the library delete a medium that only deleted posts use; slice 1a takes this over.

## Terms

The [Glossary](../../GLOSSARY.md) has **original**, **cleared video**, **kept video**, **cold storage**, **copy program** and **media key**. Here also:

- **Settled post:** every destination is `published` or `canceled`, and at least one has a `published_at`. So no reply, first comment or check is still open. A live post whose waiting comment was canceled counts too: its destination is `canceled` and keeps its `published_at`.
- **Went out:** a destination's frozen revision holds the medium in a part that is live. The main part is live once the destination has a `published_at`, also when a person marked it published; a later part is live when its row in `destination_items` is `confirmed`. A post can have variants with different media, so this is asked for each medium, never for the post. It is read from the frozen revision, because nothing fills `destination_media` today.
- **Free:** nothing needs the original any more: points 1 to 3 [below](#when-a-video-is-due) hold, and its thumbnail isn't marked as damaged.
- **Due:** a video ADR-0123 allows to be cleared now.
- **Damaged:** a stored file that is missing, doesn't open or doesn't have the SHA-256 its row names. [Damaged files](#damaged-files) says who marks one and how the mark goes away.

## Clearing a video

### Who may do what

| Action | Who | Also needs |
| --- | --- | --- |
| Turn clearing on or off, set the days, require a cold copy | owner or admin (`settings:write`), session only | confirming within the last 10 minutes, except in a request that only turns clearing off |
| See the setting, what it will clear and what is held back | owner or admin | nothing |
| Download an original | whoever has `media:read` | nothing |
| Mark "Keep" | whoever has `media:write` | nothing |
| Take "Keep" back | whoever has `media:write`, session only | nothing |
| Confirm clearing after a restore | owner or admin, session only | confirming within the last 10 minutes |
| Say whether a key's earlier copies still count after a restore | owner or admin, session only | confirming within the last 10 minutes to say yes |
| "Don't count these copies", for any key at any time | owner or admin, session only | nothing, because it only stops something |

### When a video is due

All of these hold:

1. It is a `ready` video that isn't deleted, kept, damaged or already cleared.
2. This video itself went out in at least one post; a deleted post counts here too. Every post that uses it and isn't deleted is settled, or has destinations and all of them are canceled.
3. No post that uses it and isn't deleted is `active` in the evergreen pool or belongs to a series that is `active` or `paused`.
4. The chosen days have passed since `free_since`, and since the last `published_at` of the posts it went out in.
5. The workspace is open and has the setting on, it last changed at least 24 hours ago, and it isn't waiting for a confirmation after a restore.
6. If a cold copy is required, a copy of this file was confirmed and still counts: it isn't withdrawn, and no restore holds it.
7. Publishing isn't paused, and no export of this workspace is `queued` or `running`. An export notes its files first and then copies them for up to 3 hours.
8. Its thumbnail was just read in full and isn't damaged.

**A deleted post needs nothing.** Deleting one only sets `deleted_at`; its media, its destinations and its evergreen mark stay as they are, and nobody can open it to change them. So for points 2 and 3 none of that holds a video back. That the video went out in it stays true until the post is erased for good, 30 days after it was deleted (#518). Then nothing shows any more that the video went out, so it isn't cleared by itself. That is on purpose: the file stays, and a person can delete it from the library.

**`free_since` is the one clock.** Only the task `media_clearing`, which runs every hour, sets it: to now, on a video that is free and has none. It also empties it on one that isn't free, in case something was missed, and starts it again when something went out after it had begun, such as a post that was deleted while it was being published. So nobody has to remember every event that can free a video, such as an evergreen post that leaves the pool by itself. The events that empty it are in [the list](#what-changes-whether-a-video-is-due) and nowhere else.

**Time without a look doesn't count.** Each visit of that task begins with a transaction that stores the time in `visited_at`. If the last visit was more than 2 hours ago, because the server was off, publishing was paused or the task failed, the same transaction moves every `free_since` of the workspace and the `changed_at` of its settings forward by that time, less the usual hour, and never past now. So a video that would have come due while nobody could download or keep it still has the rest of its wait, and whoever set a wrong number still has the rest of the 24 hours. An outage costs at most 2 hours of either.

### Who reads an original

Every place in the code that needs the file, and what clearing does with it:

| Who | Clearing |
| --- | --- |
| Publishing, its retries and checks, replies with media, "Send again", reminder posts, networks that fetch the file by link | waits: the post isn't settled before they are done |
| Drafts, a CSV import, approval requests and their review links, evergreen posts and their copies, series | waits, because a post uses the video |
| A workspace export | waits: nothing in the workspace is cleared while one is `queued` or `running` |
| The copy program | waits for its confirmation if a copy is required. Otherwise a video cleared between list and download is left out of the copy |
| An upload or an import by link of the same video, the encryption job, `media_check` | one after the other, by the storage-key lock, and whoever comes second reads the row again |
| The backup of the whole server | doesn't wait. It writes the database first and the files after it, so a video cleared in between looks stored in that archive and has no file |
| The library, the player, "Download", copying a post, a review link after publishing, the API and MCP | don't wait. They show that the video was [cleared](#using-a-cleared-video) |

The library's clean-up and the final delete of a workspace only remove files. A feed never adds a video to a post, and brand images, logos and first comments never use one. A new place that opens originals gets a row here and a test.

### What changes whether a video is due

This is the one list. Every event with a lock takes it before it changes anything, and the clearing holds the workspace's row, the settings row and the video's row while it decides, so whoever comes second sees what the first one did.

| Event | Lock | The wait |
| --- | --- | --- |
| Something starts to use the video: saving a draft or copying a post with it, a CSV import, scheduling, asking for approval, sending again, returning a canceled destination to draft, marking a post evergreen, starting a series (a paused one holds its video back all the time, so resuming it changes nothing) | the video's row | starts again |
| "Keep", or taking it back | the video's row | starts again |
| An upload [puts the file back](#putting-a-file-back), `media_check` [finds it there](#damaged-files), or the second step of a clearing [undoes it](#the-job) | its storage key, then the video's row | starts again |
| The original is marked as damaged, or the mark goes away | its storage key, then the video's row | starts again |
| Its thumbnail is marked as damaged | none: the next visit of `media_clearing` sees the mark, and a clearing reads the thumbnail itself | starts again once the thumbnail is good |
| The video is deleted from the library | its storage key, then the video's row | ends; a deleted video isn't cleared, the normal clean-up takes it |
| A deleted post is erased for good (#518) | none, because it can only keep a file longer | ends for a video that went out in no other post |
| The workspace is closed | the workspace's row in `workspaces` | nothing is cleared while it is closed |
| Its deletion is undone, by an owner or the operator | the same row, then the videos' rows | starts again for every video of the workspace, because nobody could download or keep one meanwhile |
| Clearing is turned on, or confirmed after a restore | the workspace's row in `workspace_media_settings`, `FOR UPDATE` | starts again for every video of the workspace |
| Clearing is turned off | the same row | nothing is cleared, and turning it on again starts every wait again |
| The days change, a cold copy is required or no longer required | the same row | goes on; nothing is cleared for 24 hours |
| `media_clearing` was last here more than 2 hours ago | the workspace's row, the settings row, then the videos' rows | goes on, [moved forward](#when-a-video-is-due) by that time |
| A workspace export is requested | the settings row, if there is one | goes on; nothing is cleared until the export has ended |
| The copy program confirms a post | its key's row, where it reads again that the key is neither revoked nor paused, then the settings row | goes on; the video no longer waits for a copy |
| "Don't count these copies", also together with revoking the key | the key's row, then the settings row, in the transaction that revokes the key | goes on; a video without another copy waits for one |
| A restore is marked | the settings row | clearing stops until it is confirmed, and every copy made before stops counting |
| Someone says whether a key's copies from before the restore count | the key's row, then the settings row | goes on |

The locks are always taken in this order: the workspace's row, the key's row, the settings row, the posts as today, the storage keys in the order of their names, the channels' queues as today, then the videos' rows, then a standing approval's row. **A transaction takes all its videos in one statement and by id,** and scheduling takes them before it checks a standing approval. Whoever uses several and may wait for one takes them all `FOR KEY SHARE` first. Once it has them all, it takes those that it changes `FOR NO KEY UPDATE`, again in one statement and by id, and only those that are converted. `FOR UPDATE` is for one video, whose storage key is locked first, or for several with `SKIP LOCKED`, as the hourly task takes them. A converted upload is locked before the video that it is a copy of ([Publishing pipeline](../architecture/05-publishing-pipeline.md)). So transactions with several videos never wait for each other in a circle. The order needs two rules for work with many posts:

- The evergreen task, the series task and a feed's check of its approved posts handle one post in each transaction. A person can have given such a feed post a video. The new posts of a feed only have images, so they stay in one transaction.
- A CSV import is all or nothing, so it stays one transaction. All its posts are new. It takes the videos of every row right after the channels' queues and before the first row.

Revoking a key or a standing approval returns many scheduled posts to draft in one transaction. It takes no video, because those posts held theirs back before and still do.

The [check of a file](#damaged-files) before a publish is a transaction of its own. Whatever else needs a marked file reads it again in the transaction it is made in, once the post is locked and before a queue or a video's row is. So nothing that holds a storage key may lock a post after it. The preflight and a download only show the answer, so they read the file outside a transaction. An event for every video of a workspace touches only those with a `free_since`, so it never waits for one that is still being converted. A pause of the whole instance has no lock, because the app may only read `instance_state`. It stops the clearing before the next video, and each video has transactions of its own.

### The job

- An hourly task, `media_clearing`, walks `sweep_workspaces` and skips closed workspaces (PRD-012). While publishing is paused it visits none. Inside `withTenant()` it finishes what was begun, and looks for candidates only where the setting is on. From slice 5 on it also looks whether [copying has stopped](#when-copying-stops), in every workspace with a settings row. It needs no new cross-tenant function.
- **It alone removes a good original of a video that stays in the library,** and never while publishing is paused or in a closed workspace. Each of its transactions checks this again and first takes the workspace's row with `lockOpen`, so closing a workspace stops a run before the next video.
- **It finishes only what was begun since the last restore.** `instance_mark_restored()` sets `original_removed_at` on every cleared video that has none, because an upload can be newer than that backup. What becomes of a file that is still there, [`media_check` decides](#damaged-files).
- **Two steps, so a crash loses nothing.** The first transaction then locks the settings row `FOR SHARE`, the storage key of the video's file and the video's row `FOR UPDATE`, checks all the points again in new statements, sets `original_purged_at` and writes `media.cleared` to the audit log. Whoever wants to change the setting or withdraw a copy meanwhile waits for it, and the numbers they read after that include that video. A second transaction takes the same key, which uploads take too, reads the row again, and removes the file only if the row is still cleared and the thumbnail still opens; then it sets `original_removed_at`. If the file is gone already, it only sets that. If the file is still there but the thumbnail doesn't open any more, it empties `original_purged_at` and `free_since` instead and writes `media.clearing_undone`, so the video can be used again and its wait starts anew. The next run finishes every cleared video without `original_removed_at`, whether the setting is still on or not.
- **The module from [One place that knows](#one-place-that-knows)** takes the lock on the video's row and empties `free_since` for every use in [the list](#what-changes-whether-a-video-is-due), so no caller can forget one. For a post that is stored already it takes all the videos the post has, not only those the request names.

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
| The thumbnail is damaged | Not cleared; the settings page lists it with that reason, `media_check` makes the thumbnail anew from the original, and then the wait starts again. Found only in the second step, the clearing is taken back and the video can be used as before |
| The server stops after the first step | The next run removes the file, also when the setting was turned off in between |
| The file can't be deleted | It is logged and tried again on the next run; the video already counts as cleared |
| An upload puts the same file back, also between the two steps | The original is back or stays, and the wait starts again in full |
| Someone uploads the same scene as another file, such as the first source after a converter update | A new video. The cleared one stays cleared |
| It is posted once more, and that is settled before the next run | Not cleared; the wait starts again in full |
| An evergreen post leaves the pool, or a series ends | The wait starts at the next run |
| Its only post that isn't settled is deleted, also one with an active evergreen mark | That post doesn't hold it back any more; the wait starts at the next run |
| Every post it went out in is deleted | It can be cleared like any other, until those posts are erased 30 days later. After that it stays until a person deletes it from the library. Deleted posts aren't copied, so if a copy is required and there is none, it waits, and a person can delete it from the library |
| A person deletes it from the library | Refused while a post that isn't deleted uses it (409 `media_in_use`). 30 days later the clean-up removes the row, the original and the thumbnail, once the deleted posts that had it are erased too |
| A backup is restored | Clearing waits until an owner or admin confirms it on the settings page, and then every wait starts again |
| A copy was withdrawn after that backup was made | The backup doesn't know that, so after a restore no copy from before counts until a person says so for its key. The page that confirms clearing shows how many are open |
| A workspace export is requested, also while the job runs | The request first: nothing more is cleared until the export has ended, also when it fails or the clean-up ends a stuck one. The clearing first: that one video is cleared, and the export lists it under `cleared` |
| The workspace is closed, also while the job runs | The closing first: nothing more is cleared. The clearing first: that one video is cleared |
| A workspace is closed until after a video was due, and then opened again | Not cleared; the wait starts again in full |
| The server is off for days, and the video would have come due meanwhile | Not cleared by the first run. That time doesn't count, and the date people see moves with it |
| Someone sets too few days or no longer requires a copy, and the server is off soon after | Not cleared by the first run either. They still have the rest of the 24 hours to correct it |
| Only the database is restored, to a time when a video was cleared that someone has put back since | The first `media_check` finds the good file, so the video isn't cleared any more and its wait starts again. Nothing removes the file before that |
| Only the media folder is brought back, with files of videos cleared since | The weekly `media_check` finds them. Those videos aren't cleared any more, and their wait starts again |
| Only the database is restored, or a backup that ran while videos were cleared, so cleared videos look stored | The first `media_check` after a restore marks every file that is missing as damaged. Scheduling such a video is refused with `media_damaged`, until its file is put back or the post gets another one |

### Using a cleared video

| Where | What happens |
| --- | --- |
| Post page, calendar, media library, review link | The thumbnail with "Video deleted after publishing" and, where there is one, the link to the post on the network |
| Copying a post, saving a draft that already has it | Works. The composer shows the thumbnail and asks for the video again. It puts whatever the upload gives in that place, the same video or a new one |
| Adding it to a post that doesn't have it | Not offered in the picker; over the API 422 `media_cleared` |
| Scheduling, asking for approval, marking evergreen, starting a series | 422 `preflight_failed` with `media_cleared` at that medium |
| Workspace export | The thumbnail goes in, and the manifest lists the video under `cleared`, not under `missing`, also when the thumbnail can't be found |
| API and MCP | A media asset gains `original`: `stored`, `cleared` or `damaged`, `clearsOn`, a date or null, and `clearingPaused`, true while publishing is paused on the whole server and the date doesn't count |

### What people see

- **Settings → Storage:** the switch, the days, "Only after a cold copy", how much space videos take, how many would be cleared and how much space that frees, and the videos that are held back with the reason. Turning it on shows those numbers first.
- **Post page and library:** "The video file will be deleted on 12 January", with "Keep" and "Download". The date is the earliest one: `free_since` and the days, and at least 24 hours after the setting last changed. There is none while the video doesn't wait, so also until the first run after its last post went out, while clearing is off, and while it waits for a confirmation. While publishing is paused on the whole server the pages name no day, and "Keep" stays. The next hourly run after that time deletes the file.
- **No mail for each video.** The date is visible beforehand, and the audit log records each clearing.

"Keep", "Don't keep", the setting and "Go on deleting" each say what shall be so. So no press is ever answered with the result of an earlier one:

| Event | The next press of the same button |
| --- | --- |
| It worked | A new request |
| The answer was lost, whether the server had done it or not | A new request. If it is so already, the server changes nothing. If someone has changed it back since, it is set again |
| It was refused, also for want of the password | A new request |
| The server holds its key for another request | A new request |
| It is pressed again later | A new request |

## One place that knows

Before slice 1a seven places decided on their own whether an original can be used, and three of them didn't look at `original_purged_at`. Nothing set it then, so nothing was broken. Slice 1a replaces them with one module in `records/`, `original-availability`, with one question for reading and one that locks for use. A structure test refuses `original_purged_at` anywhere else in production code, apart from the clearing itself, the upload, `media_check` and the export.

`sweep_media_gc` keeps its name and result ([ADR-0056](../adr/0056-least-privilege-global-tables-third-revision.md) allows ids only). [ADR-0123](../adr/0123-published-videos-can-be-cleared.md) amends which rows it returns: a migration drops its condition `original_purged_at IS NULL`, so that a deleted, cleared video is cleaned up like any other, with a matching index. Clearing is a task of its own and isn't one more case in that job.

**Whether a post uses a medium** is one question too, and a deleted post doesn't. The library and the clearing ask it there. The clean-up asks another one there: whether any row still points at the medium, those of deleted posts included (#518).

### Putting a file back

One rule for videos and images, wherever they are uploaded:

- **The same file** is an upload whose own SHA-256, or the one of its converted result, is the `sha256` of a video or image this workspace has. Before slice 1a only the converted result was compared. But what people get from "Download" and from the copy program is that result, and converting it once more gives other bytes, so it would become a second video. So the upload's own hash is looked up first, and a match isn't converted.
- **Then, under the storage-key lock,** the file is put in its place if none is there or the one there is damaged, `original_purged_at`, `original_removed_at`, `damaged_at` and `free_since` are emptied, and a damaged thumbnail is made anew. A video deleted from the library less than 30 days ago comes back this way, as today.
- **Any other file is a new video,** also the first source once a converter update changes the result. Its row can't stand for the old one, because approvals and sent posts hold the old hash. In the composer it takes the old one's place in that post, and the message says that it is another video. Other posts keep the old one until someone changes it there too.
- **The store replaces a damaged file, and only by the right one.** Whoever stores a video, image, thumbnail or logo also gives the SHA-256 it must have. `put` compares its temporary file with that before anything else. If they differ, it fails and nothing is replaced. If they match, the new file takes the place of a missing or damaged one, and a good one stays. From slice 3 on, one that is plain or under an older key version is replaced too. `kronaut import` only writes into an empty folder, so nothing changes for it here.

### Every outcome of an upload

Of a video, unless the row says otherwise. An image follows the same rows; what it is compared by is the file made from it at the upload. That file is never larger than an upload may be, 8 MiB for an image and 300 MB for a video, so what "Download" gives can always be uploaded again. Only an image stored before slice 1a can be larger.

| What is uploaded | Result |
| --- | --- |
| The file from "Download", while the video is stored | No second video; the upload names the one that is there |
| The same, after the video was cleared | The original is back in its place, the posts show it again, and `media.restored` is in the audit log |
| The same, less than 30 days after the video was deleted from the library | It is back in the library, as before |
| The same, once the clean-up has removed the video | A new video, converted like any other |
| The same bytes in another workspace | A new video there. One workspace never learns what another one has |
| The same file while an upload of it is still being converted | Both are converted, or the second matches the first one's result; one video stays |
| The first source of a cleared video, with the converter that made it | The converted result is the same file, so the original is back |
| The first source after a converter update, or another file of the same scene | A new video. The cleared one stays cleared; in the composer the new one takes its place in that post, and a message says that it is another video |
| An image that converting makes larger than 8 MiB | It is converted anew with a lower quality, or a PNG with tighter packing. One that still doesn't fit is refused as too large |
| Another file in place of a cleared video with an AI label | The new video gets the label too; the library can remove it, unless an API key or agent set it |
| A file whose bytes don't match the hash named for it while it is stored | It fails, nothing is replaced, and the job tries again |
| The video is deleted from the library while the upload is stored | The upload brings it back, or it is a new video; the storage-key lock puts one before the other, and a file that a row names is never removed |
| The server stops while the file is written | The temporary file stays behind and goes after a day; the job tries again |

### Damaged files

- **The mark** is `damaged_at`, on `media_assets`, `media_renditions` and `brand_logos`. It is a note for the system page, which lists all three kinds, and for the check below. It never decides: when someone schedules a post with a marked file, or a program wants to copy it, that check runs first, and if the file is good, the work goes on. The mark goes away with the next look that isn't part of scheduling a post, such as the preflight, a download, the publish or the daily look: scheduling must not change a medium's row before it holds all the media of the post.
- **Publishing runs the check on every file it needs, marked or not,** before the first step that sends the file or signs a link to it. The app does this before it calls the broker, which can only read the files; it still compares each one it uploads, as PRD-010 says. When an earlier try may have given the network the files already, the app calls the broker first, without links, and checks only if the network needs a file again. Without the check, a network that fetches the file by link would fail with an error of its own that doesn't name the file.
- **The app sets it** whenever it opens a file itself and finds it damaged: when it publishes (the broker reports it to the app), clears, makes a brand image, lists files for a copy, makes an export or encrypts old files. The media server has no database: it answers 404 and writes a line to its log, and the weekly look finds the file.
- **A publish ends at once only when the file itself is wrong:** it was read and has other bytes, or a part of it doesn't open. A file that is missing or can't be read, for example while a disk is away for some minutes, is an error before the send like any other: the post is tried again as today, and ends with `media_damaged` only when no attempt is left.
- **A workspace export checks each file in full before it adds it.** A damaged one is listed under `missing`, as a missing one is today, and the export goes on. The check comes first, because a file that breaks off inside the archive can't be taken out again.
- **The evergreen task and the series task don't look at the mark.** They schedule as they do today, and the check before the publish decides, so a disk that is away for an hour doesn't end a series. If the file stays damaged, that one post ends as failed with `media_damaged` and the usual notification. So the workspace learns of it, and the pool or the series goes on.
- **The check** compares the whole file with the hash of its row. One that is back and matches loses the mark. It reads the file in whatever form it finds, plain or under an older key version. It writes a plain one anew with the current key before anyone else gets it, and any that loses its mark. One under an older key that was never marked opens for everybody, so that is left to the [job](#every-outcome-of-the-change-over). The hash in the row proves that it is the right one.
- **A daily task, `media_check`,** runs it for every marked file. It also makes a damaged thumbnail anew from a good original, in the step that made the first one. The new picture can have other bytes. So it gets a storage key of its own, made from them, and one transaction puts key, hash and size into the thumbnail's row and takes the mark away. The old file then goes like any other that no row names. From then on a thumbnail's key can change, so the library's clean-up reads it again once it holds the video's row. If the original is cleared, the thumbnail comes back when someone puts the file back. A damaged logo is uploaded again in the brand's settings.
- **Once a week, and first of all after a restore, it checks every original, thumbnail and logo that should be there,** one after another. So a file that only viewers missed is found too, and so is a media folder that someone brought back from an old backup by hand. If files should be there and it finds none of them in the whole instance, or can read none, it changes nothing, the system page says that the media folder is empty, the wrong one or unreadable, and it looks again the next day. `media_checks` keeps for each workspace how far a look has come, so one that was stopped goes on there. `instance_mark_restored()` deletes these rows, so after a restore every look starts from the beginning.
- **If a cleared video has a good file after all, the file counts and not the mark.** It can come from a restore, an old folder or an upload that was deleted while it converted. Under the storage-key lock, `media_check` reads the row again, empties `original_purged_at`, `original_removed_at` and `free_since` and writes `media.clearing_undone`. If the workspace clears videos, this one goes again after its full wait. A file that was read in full and has other bytes is removed, once it is older than 7 days and publishing isn't paused. One that can't be read stays for the next look. A video without `original_removed_at` is left to `media_clearing`.
- **The weekly look also removes the parts of an upload whose video was rejected.** Today they stay for good when the server stops right after the row says `rejected`.
- It visits closed workspaces too, so that everything is there after an undone deletion. It leaves out a workspace whose 7 days are over.
- **Nothing is written back after a removal.** Whoever puts a file in place for a row that exists already, such as a new thumbnail or an encrypted file, does it in one transaction. That takes the workspace's row `FOR SHARE` and ends if the 7 days are over, then takes the storage key, and then reads the file's row again. The final delete of a workspace holds the workspace's row while it removes files, so it comes before or after, never in between, and reads the storage keys after it has that row. The clean-up of unused logos removes a file as the library's clean-up does: under the storage key's lock, and only if no row names it.

### Long jobs

Three jobs read many or all stored files: `media_check`, the [change-over](#every-outcome-of-the-change-over) and the check for [files nobody owns](#one-door). They share one named queue, `stored-files`, so only one of them runs at a time. `media_clearing` isn't one of them: it reads only the thumbnails of videos that are due, and must not wait for hours behind a look at every file. Each works for at most an hour, then goes to the end of the queue and goes on later where it stopped. `media_check` keeps that place in `media_checks`, the other two in the job itself. A start of the app lets the change-over begin from the first file again, so it does after an import or a [lost key](#the-key). The worker gets a fifth slot with this queue, so publishing keeps as many as today. Slice 1b adds both, and corrects the numbers in [Media](../architecture/07-media.md) and [Operations](../architecture/11-operations.md).

## Encrypted files

### The format

- A header with a format version, the media key's version and a random 32-byte salt.
- The file key is `HKDF-SHA256(media key, salt, "kronaut/media-file/v1" ‖ name)`. The name says what the file is: `object:<storage key>`, `part:<staging key>:<number>` or `export:<export id>`. So two parts of one upload can't be swapped. The header is authenticated with every part.
- Parts of 64 KiB plain text, each sealed with AES-256-GCM. The nonce is the part's number and a mark for the last one. The key is new for every file, so no nonce repeats under one key.
- **The size isn't in the header,** because a workspace export is written before its size is known. It follows from the length of the file. Opening a file first checks its last part, so a shortened or swapped one fails at once. A changed part in the middle fails when it is read, and the stream ends there. Whoever needs the whole file, such as publishing, checks it in full first.
- The store returns the plain size and the plain SHA-256, as today.

### One door

- `packages/media` alone reads and writes stored files. It gains `list()`, which the backup uses instead of walking the folders, a way to read and write a file as it lies, without opening or sealing it, which only the backup and the import may use, and a place for the parts of an upload, which hands out one joined, plain stream.
- **Temporary files:** a stop in the middle of writing can leave one of the store's own behind. From slice 1a on the library's clean-up, `media_gc`, removes those older than a day, as it already does for those of uploads.
- **A check for files nobody owns:** once a day `unowned_files` asks `unowned_media_keys` about every stored file, and every folder with parts of an upload, older than 7 days. One that no row names is asked about again under the storage-key lock and then removed. It stays off for 7 days after a release and in a database that is younger than 7 days, and an error ends the run without removing more. Nothing goes either from a folder in which none of the files that rows name can be read, because it may be the one of another server. It runs daily and not weekly, because the system page would call a weekly job overdue for most of a new server's first week.

### The converter

- A container of its own from the same image, `--role=converter`: no secrets, no database, no network, and a working volume that only it mounts. With the app it shares nothing but a Unix socket. Compose limits its memory, its processes and the size of each file it writes (1 GB), so a video can't fill the server's disk.
- The app sends the plain source over that socket. The converter does all that opens a video: it reads its facts, converts it, reads the facts of the result and takes one frame of it as a picture. It sends the video and the picture back, each with its SHA-256 and size first. The app stops above the largest size allowed, checks the first bytes, and encrypts while it reads. [`put`](#putting-a-file-back) compares the bytes with the hash that was named, so a result that lies about itself is refused. The app never parses the video itself, and makes the thumbnail from the picture in its normal image step.
- **One video, one start.** The converter takes one connection and no second one. Then it empties its working volume and ends, and Compose starts it again. It empties the volume at every start too, so nothing plain stays after a crash.
- **The video tools can't outlive their video.** Nothing of one video may stay there and wait for the next one. So the process that takes the video is Kronaut's own and runs as another user than the tools. It passes on what they made as bytes and never opens it, apart from the facts, which are short text. The tools can't stop it, read its memory or reach the socket. They can write only to the files it made for the results, and to `/tmp`, which lies in memory and is gone with the container.
- **When that process ends, the container ends and everything in it.** That is soon after the results are sent, once the app is gone, or 30 minutes after it took the video, whichever comes first. It has no right to stop a tool, so ending is also how it stops one that runs longer than 20 minutes ([ADR-0054](../adr/0054-video-pipeline.md)) or gives out too much. It tells the app why first. It runs at a low priority from its start, and the tools with it.
- **To start the tools as another user** the container starts as root with one right only, to change users (`SETUID` and `SETGID`). No other Kronaut container has that. The compose lint holds it, and slice 4 adds the exception to the [Security](../architecture/06-security.md) chapter. Tests and a developer's own server start the same process without a container and without a second user. That needs a switch, which the compose lint forbids.
- The stack gains one container. Slice 4 measures its idle memory.

### Every outcome of a conversion

| Event | Result |
| --- | --- |
| The converter is starting, busy or away | The app sends nothing. The job goes back into the queue at once and tries again 10 seconds later, with the attempts it had. The worker writes with its heartbeat since when every try has failed, and leaves that empty while the converter works for it or no video waits. When that is 10 minutes ago, the system page says that the converter is away |
| It can't change users, or can't empty its volume | It takes no video and says why in its log. For the app it is away |
| It takes the video | One attempt of 3 is used. The app counts it in the video's row before it sends the first byte, because the queue counts whenever it hands a job out |
| All results arrive and match their hashes | Ready, or a duplicate, as today |
| The source can't be read, has no video, is too short or too long, or the result is over 300 MB | Rejected with that reason, as today |
| A tool fails otherwise, runs out of memory, runs for more than 20 minutes or gives out too much | Tried again; after the third attempt `video_unreadable`, as today |
| The connection breaks before all results are there, the 30 minutes are over, or a result is of another type or not what its hash says | The same |
| The app stops in the middle | The converter notices it and ends. The job runs again after the start, with one attempt used |
| Many short clips follow each other | After a short clip the converter ends 10 seconds after its start at the earliest. Docker would otherwise wait longer and longer, up to a minute, before each new start |
| `media_check` needs a picture for a thumbnail and the converter isn't free | The run tries again a little later, as long as it lasts. What is left stays marked for the next day |

### The key

- **The media keys lie in a folder of the secrets,** `media_keys`, one file for each version, named by its number. Whoever may have the key gets the whole folder, read-only. So a new version needs no change in Compose, and the safe copy of the secrets holds all of them.
- `init-secrets.sh` makes version 1 when the folder is empty, and the next version when it is called with `--new-media-key`. Each time it says to copy the secrets to the safe place again. The system page reminds of that copy too. The guide's command gives each copy a name with date and time, so a new one never takes the place of an older one.
- **`instance_state` keeps the fingerprint of each media key version,** an HMAC of a fixed text. The app stores it through `record_media_key` when it starts with a version that has none. The app and the broker compare them at start. If the key of a stored fingerprint is missing or differs, they stop with a message that names every such file to bring back. The broker starts first, so for it a version without a fingerprint is no difference. A process that meets a version it hasn't read yet reads the folder of keys once more before it calls that an error.
- **The media server has no database.** The app keeps a small state file in the media folder: the fingerprints, and whether plain files are refused, authenticated with the media key. It writes the file anew whenever it says something else than the database, or is missing: at each start, when the change-over ends and at the start of each daily `media_check`. So a media folder brought back by hand, with an older state file or none, is right again within a day. The guide says to restart the app after that, which does it at once. The media server reads the file again when it changes. Without a valid one it serves nothing and says why in its log.
- **Key versions are never removed.** A new one lies beside the old ones. From the app's next start on new files use it, and the [background job](#every-outcome-of-the-change-over) moves the old files to it. The old versions stay in the secrets for good, because a kept backup or a file that comes back may need them. So there is one rule for all: every version with a fingerprint has to be there.
- **The backup's manifest names every version with its fingerprint,** those in the dump and those there after the last file. `kronaut import` compares them before it restores anything and refuses when one is missing or differs, as it does for KEKs.
- **`record_media_encrypted` stores the newest version that every file has reached.** The job runs every day and after each start. Until it names the newest one there is, each run opens every file and compares those that are behind; after that, one reads only the first bytes of each, to find files that somebody put back. Only a run that left no workspace out and failed in none may store it, and not while a file is missing that was marked less than 7 days ago.
- **A key that is lost for good costs the files, not the database.** The operator stops the server apart from its database and says so with `kronaut media forget-key <version>`, which refuses while the app runs, or for a backup with `kronaut import --lost-media-key <version>`. Without `--yes` the first only says what it would do. Then the fingerprint is dropped, what `record_media_encrypted` stored is emptied, and a security event is written. The next start takes the key that is there then. The job looks at every file again and [marks those that don't open](#damaged-files), also when none of them opens any more, and an upload puts them back. The message that stops a start or an import names this way too, after the one to bring the key back.
- `kronaut media open <folder> --out <folder>` turns the encrypted files of an unpacked backup into plain ones, for manual recovery. A file that is there already stays as it is, so it can be repeated after a stop.

### Every outcome of the change-over

One job, `media_encrypt`, encrypts the old files and moves files to a new key version. It visits closed workspaces too, so an undone deletion doesn't bring back files nobody can open, and leaves out those whose 7 days are over. While there is such a workspace, the job ends without storing that all files are done; the final delete takes its files, and the next run finds none left out. If files should be there and it finds none of them, it changes nothing, as `media_check` does. On a server without any media it is done at once. It takes the originals of ready media that aren't cleared, thumbnails and logos.

| Event | Result |
| --- | --- |
| Update with existing plain files | They are read as before. For one after another the job compares the plain file with the SHA-256 in its row, writes the encrypted file beside it, opens that one and compares again. Then it takes the storage-key lock, and only if the row still names the file, isn't cleared, and the old file is still there, it renames the new one over it |
| The video is cleared or deleted while the job encrypts it | Under the lock the job sees that and drops its temporary file, so a removed file never comes back |
| A file is missing or doesn't match its row | It isn't encrypted, so a damaged file never looks like a good one. What is there stays, and it is [marked as damaged](#damaged-files) |
| A good file turns up later, from an old plain backup or a disk that was away, also when the change-over is long finished | The job's next run, on the next day or right after a restart, finds it by its first bytes, compares it with its row, encrypts it and takes the mark away. Until then nobody is served it, by link or as a download. A publish, an export or a cover that needs it encrypts it first |
| A good file turns up while the change-over still runs, or a clearing is taken back | It is encrypted before its row changes, because the job may have passed it by |
| Two servers run for a while, one of them still with the older key version | It leaves the files of the newer version as they are, and doesn't store that all files are done |
| Parts of an upload, finished exports and temporary files, which have no such row | They aren't touched and are read as plain files, or under the older version. They go by themselves, when the video is converted or the upload or export runs out, those of a rejected video at the latest with the next [weekly look](#damaged-files), and temporary files [after a day](#one-door). The change-over doesn't end while one is there. The copies that the video tools work on don't count: they are plain until the converter has its container (slice 4), and go when the conversion ends |
| A file has the newest version already | The job only opens it, and marks it as damaged if it doesn't open. After the change-over it only reads its first bytes, and the rest is left to the weekly look |
| The server stops in the middle | The old file is still whole. The temporary one goes [after a day](#one-door) |
| A file is missing, for example because a disk is away | It is marked. Nothing is stored as done until it is back, or 7 days after it was marked |
| Files should be there, but the media folder is empty, the wrong one or unreadable | Nothing is marked and nothing is stored as done; the system page says so |
| A workspace is closed and its 7 days are over, but its files are still there | They are left alone, and nothing is stored as done until the final delete has removed them |
| All files of all workspaces are done, apart from those marked as damaged | `record_media_encrypted` stores it, and the state file says so too. From then on nobody is served or sent a plain file; the app only reads one to compare it and encrypt it |
| A new key version is added | New files use it, and the job moves the old ones |
| It is added while a backup runs | The manifest names both versions, so an import refuses without the new one |
| A key version is missing, or another key lies in its place | The app and the broker don't start, and an import of a backup that names it refuses. The message says which file to bring back |
| A backup from before a new version is restored | The import empties what `record_media_encrypted` stored, and the job moves the files again |
| A key is lost for good | The operator [says so](#the-key), on the server or with the import. The app starts, and the files that don't open are listed as damaged |
| Not enough disk space for a temporary file | The job waits and the system page says so |
| A backup with plain files is restored later | The import empties what `record_media_encrypted` stored, and the job runs again |
| Going back to an older version | Not possible once a file is encrypted. The release notes say so, and the update steps make a backup first |
| A file is damaged | 404 for a viewer, or a stream that ends where the damage begins; a publish ends with `media_damaged` before the part with that file is sent, also on a network that would fetch the file by link, and the app marks the file. An [export](#damaged-files) lists it and goes on. If the file is only missing or unreadable, the publish is [tried again first](#damaged-files) |

## Cold storage

### The two routes

| Route | Scope | What it does |
| --- | --- | --- |
| `GET /v1/workspaces/:workspaceId/cold-copies/posts` | `media:copy` | Settled posts that aren't deleted and that this key hasn't completed, the one that [went out first](#when-copying-stops) at the top, 20 at a time with a cursor. For each destination that went out: ids, times, network, the text as sent, the link and its media; for each medium that [went out](#terms) its id, kind, type, size, position and a download link for 6 hours. A cleared video is marked `cleared`, and a file that is missing or doesn't open `unavailable`. With `?outstanding=true`: the completed posts for which this key still lacks a file that is there now. `everyDays`, from 1 to 90, is required: the days between the program's runs, which the server stores with the time. Each answer also names the server's media address, and how many posts this key has completed: different posts whose completion counts |
| `POST /v1/workspaces/:workspaceId/cold-copies/confirmations` | `media:copy` | One post with the SHA-256 of each file saved, or, for a completed post, of the files that were outstanding. 200, or 409 `copy_mismatch` naming the files that differ |

- Neither answer names the expected hash. The media API shows it to a key with `media:read`, so it guards against a faulty program, not against someone who holds two keys.
- **Only an API key for the whole workspace can hold `media:copy`,** and no other scope beside it. The form, the route (422) and a database CHECK on kind, resource scope and scopes say so. The consent page for agents neither offers nor accepts it, and `scopes_supported` leaves it out, although both show every grantable scope today.
- **A key works only while its owner is an owner or admin,** as whoever turns clearing on must be. Otherwise it gets 403 on both routes.
- Each key has its own progress. A new computer gets a new key and fetches everything that is still there.
- One confirmed copy by any key that was live at the time is enough for clearing. A medium that never went out isn't listed, so it is neither copied nor cleared. A revoked key's confirmed copies keep counting, unless an owner or admin presses "Don't count these copies". The page "Copies" offers that for every key, whether it is live, revoked or expired, and revoking a key asks for it too. If the key goes on, its posts are listed for it again, as after a No below.
- **After a restore every earlier copy is held,** also those of revoked keys, because a backup doesn't know what was withdrawn or revoked later. Confirming a paused key ([ADR-0111](../adr/0111-agents-wait-after-a-restore.md)) asks "Do the copies it made before still count?", and the page of copies asks the same for keys that are revoked or expired. A paused key can't be confirmed without an answer. Yes releases the copies and the completed posts. No withdraws both; if the key goes on, those posts are listed for it again, and the program reads the files back from the disk and confirms them anew. For a revoked or expired key without an answer they don't count, and the videos wait.

### The program

- Runs on Windows, macOS and Linux with Node, as a package in this repository, `apps/copy`. Setting it up asks for the server's address, the key, the folder and the days between runs, 1 to 90, and shows the media address the server names, for the person to confirm. For a server behind Cloudflare Access it also takes a service token, as [connecting an agent](../guides/connect-an-agent.md) does.
- **It calls only those two addresses,** over HTTPS and without following redirects. The key and the service token go only to the server's address. A link to anywhere else is an error, and a new media address has to be confirmed by a person at that computer.
- **Each run has two parts:** first the new posts, then the outstanding files. So a file that can't be read never holds up newer posts, and it is fetched as soon as it can be read again.
- It registers itself with the system's own scheduler, checks once a day whether a run is due, and so catches up after the computer was off.
- **Folders:** `2026/2026-12-30_<post id>/` with `post.txt`, `post.json` and `1.mp4`, `2.jpg` in order. No name contains text from a post.
- **Saving a file:** download to a temporary name, stop above the announced size, check the type by its content, flush it to the disk and rename it. Then read it back, compute the hash, and confirm only when every file of the post is in place. The guide names what this [can't prove](../adr/0125-a-program-copies-published-posts-to-the-customers-disk.md#known-limits) and how to test a new disk. A download that broke off goes on where it stopped, also in a later run, so a slow line gets a large video in the end. After a 409, a file written in this run is deleted and fetched again on the next one. A file from an earlier run is never deleted, whatever the server says: the program keeps it under another name, fetches it anew and warns. The server can't make it lose a copy that way.
- **Its own count:** when the server says that this key completed more posts than the folder holds, the program warns, because someone else may be using the key.
- It never follows a link inside its folder, never overwrites, and ends the run with a clear message when the disk is missing or has no room for the next file. For every post that fails it says why, in a log beside its settings. A missing disk never makes it start a new folder: a marker file in the folder shows it is the right one.
- The key lies in a file only that user can read.

### When copying stops

- **What counts is a finished copy, not a run.** A program that starts on time but can't save anything, because the disk is full or every file differs, has stopped copying too.
- **A workspace has one clock,** `copy_waiting_since`, whatever keys it has. It runs while a post waits: one that is settled and not deleted, has no copy that counts, and no later post has one either. So one post that never succeeds doesn't run it once a later one is copied. It only runs if a copy is required or the workspace has ever had a key for copying.
- **A post copied without a file proves nothing about files.** One that is only text, or whose files were all cleared or `unavailable`, counts as a later one only for posts that have no file themselves. So it can't hide that no file can be saved.
- **Later goes by the time a post's last channel went out,** the newest `published_at` of its destinations. A post can be settled weeks after that, when someone cancels a channel that failed. If copying has stopped meanwhile, not that post starts the clock but the next one.
- `media_clearing` sets the clock to now when a post waits and it is empty, and empties it when none waits. The clock also starts again when a key completes a post (one without a file only while none with a file waits), when someone makes a key for copying or confirms one after a restore, and when a program names other days between its runs than before. After a restore it is empty.
- **Owners and admins get a notification,** in the app and by mail, when the clock has run for its limit. The limit is twice the longest days between runs of any key that works and whose program has asked at least once, and at least 7 days. Without such a key it is 7 days. A key works if the server would let it in now.
- **While the clock runs on, no second one comes.** Whenever it starts again or is emptied, `copy_stopped_at` is emptied too. So a repair that doesn't work is told, and so is the next stop.
- **It doesn't matter why copying stopped:** the program doesn't run, it can't save, the key is revoked, expired or still paused, or its owner was removed or is no longer an owner or admin. The notification also comes after someone revoked the last key on purpose, because the others may still rely on the copies.
- [Time without a look](#when-a-video-is-due) moves this clock forward as well. So neither a server that was off nor a workspace that was closed for days is taken for a program that stopped.
- The notification says when a program last asked and how many posts wait.
- **One of two keys that stops while the other goes on** sends nothing, because every post still gets a copy. Settings → Storage shows for each key when its program last asked and what it still lacks, and says to revoke a key whose computer is no longer used. It also lists every post that went out and has no copy, the oldest first, and says which of them wait because a channel failed or is still open. Why a copy fails is what the program says on its computer.
- Videos wait as long as it takes. Settings → Storage shows how many wait for a copy and their size.

### The history of copies

Settings → Storage has a page "Copies" for owners and admins: each confirmed post, newest first, with the time, the key's name, whether that key was revoked, whether the copy counts, is held after a restore or was withdrawn, and its files, those still outstanding marked. It can be narrowed to one key. That is where someone sees a confirmation they can't explain, and there they choose "Don't count these copies" and revoke the key if it is still live.

### Every outcome of a confirmation

| Event | Result |
| --- | --- |
| All hashes match | Recorded with time and key; the post leaves that key's list |
| One differs or is missing | 409, nothing is recorded, the program fetches those files again and keeps any older file beside the new one. The server then checks its own file once against its row. If that one is damaged, it is marked, and is `unavailable` until a check finds it good, instead of failing on every run |
| After a No, a post is confirmed anew by the same key | A new row beside the withdrawn one. The post counts once, so the program doesn't warn, and the history shows both |
| A video that was copied is deleted from the library, and its row goes 30 days later | The history keeps the line with time, key, type, size and hash, marked as deleted. An outstanding file leaves the list with its row |
| The program lists posts on every run but confirms none | The notification above, although it runs |
| The key was made, but its program never ran | The notification above, also when the key was made because of an earlier one |
| The only key expires or is revoked, its owner is removed, or nobody confirms it after a restore | The notification above |
| The workspace was closed or the server was off for days | That time doesn't count, so there is no notification because of it |
| A post is live on some channels and failed on another | It isn't settled, so it isn't copied yet, and its video stays. Settings → Storage lists it and says to retry or cancel the failed channel |
| One post fails on every run while later ones with a file are completed | No notification; Settings → Storage lists it |
| Every post with a file fails, for example because the media address changed, and posts that are only text are completed | The notification above, once |
| Someone uses a new key and forgets the old one, and later the new one stops | The notification above; the old key can delay it to twice its own days, but not hide it |
| A file is `unavailable` on the server | The post completes without it, and the file is stored as outstanding for this key. It doesn't count as copied, so its video isn't cleared, and Settings → Storage lists it |
| An outstanding file can be read again | The next run fetches and confirms it. From then on it counts as copied |
| An outstanding file still can't be read | It stays outstanding |
| A video was cleared before its post was completed | The post completes without it, and the file is stored as outstanding too. It isn't listed while it is cleared. Once someone puts the video back, the next run fetches and confirms it, and it can be cleared again |
| The computer stops or the disk is unplugged before the confirmation | Nothing is recorded; the next run finds what is there, reads it back and fetches the rest |
| The answer is lost | The program sends the same confirmation again and gets 200 |
| The video was cleared between list and download | Its download fails; the next list marks it as cleared, and the copy completes without it, as above |
| The post was deleted meanwhile | 404; the program keeps what it has and moves on |
| The key is revoked or paused, or its owner is no longer an owner or admin | 401 or 403; the program stops with a message and tries again on its next run |
| The workspace is closed | 404 on the list; the program stops with a message and tries again on its next run |

## Data

One migration per slice; the numbers are given at build time. Every new table and column is entered in the workspace export's lists.

- **`workspace_media_settings`:** `workspace_id`, `clear_after_days` (1 to 365, null means off), `changed_at`, `paused_at` (set by `instance_mark_restored()`, as for keys and webhooks), `visited_at`, `require_cold_copy`, `copy_waiting_since`, and `copy_stopped_at`, when the notification was sent; `instance_mark_restored()` empties the last two. Making the first key for copying adds the row if there is none, with clearing off.
- **`media_checks`,** from slice 1b on, a row for every workspace that `media_check` has visited: `workspace_id`, `checked_at` of the last full look, and `next_key`, where the present one goes on.
- **`media_assets`:** `kept_at`, `free_since`, `original_removed_at`, `damaged_at`, and from slice 4 on `conversion_attempts`; `original_purged_at` exists. **`media_renditions`** and **`brand_logos`:** `damaged_at`; the app may only read, add and delete logos today, so it needs the right to change that column.
- **`cold_copies`:** workspace, grant, post, asset, kind, size, `sha256`, `confirmed_at`; and **`cold_copy_posts`:** workspace, grant, post, `completed_at`. Both also have `held_at`, set by `instance_mark_restored()` and emptied by a person's yes, and `withdrawn_at` with `withdrawn_by`, set by a No or by "Don't count these copies". A row counts while neither is set.
  - Rows are never deleted and only these marks change, so the history stays. A unique index over the rows that aren't withdrawn allows one for each key and post, and for each key, post and file. So a new confirmation after a withdrawal is a new row, and a repeated one changes nothing.
  - Post and asset are plain ids without a foreign key, so cleaning up a video or erasing a post neither fails nor takes the history along. The rows go with the workspace.
- **`cold_copy_outstanding`:** workspace, grant, post, asset, `since`. It refers to the asset and the post and goes with them. A withdrawal removes the rows of that key, because its posts are listed in full again.
- **`access_grants`:** `media:copy` in the allowlist of scopes, and the CHECK that a grant with it is an API key for the whole workspace without another scope; `copy_every_days` and `copy_last_run_at`.
- **`worker_heartbeats`:** from slice 4 on `converter_away_since`, empty while the converter works or nothing waits for it.
- **`cron_runs`** takes the outcome of every run of `media_check` and `media_encrypt`. One that finds or can read none of its files, or has no room for a temporary file, ends as an error with that reason, which the system page shows as it does today. An hourly task, `damaged_files`, counts the marks of every workspace, and its run keeps the counts for that page. So no database function has to read the rows of all workspaces.
- **`instance_state`:** the media key fingerprints and the newest version that every file has reached, written only through the entry points of ADR-0124 and by an import, and when publishing was last released, written by `instance_release()`.

## Slices

Each is its own PR, unless it says otherwise. They go in this order.

**Slice 1a: one place that knows, and the download.** The module, the structure test, the `sweep_media_gc` migration, one answer to whether a post uses a medium, putting a file back, `original` in the API with `stored` and `cleared`, "Download" on the post page and in the library. Done when a test sets `original_purged_at` by hand and every row of [Using a cleared video](#using-a-cleared-video) holds, a download link can't be made from a normal media link by changing it, a medium that only deleted posts use can be deleted and is gone once those posts are erased, every row of [Every outcome of an upload](#every-outcome-of-an-upload) about a stored, cleared or deleted file has a test, wrong bytes never replace a good file, and a temporary file that a stop left behind is gone after a day.

**Slice 1b: missing and damaged files.** Two pull requests: first the mark, the check before each publish, scheduling, the export, putting a file back and what people see of it; then `media_check` with its queue and the repair of thumbnails. Together they bring `media_check`, `damaged_at`, `original: damaged`, the check before each publish and in the export, the queue `stored-files` with the fifth slot. It is a slice of its own because it changes how a post goes out. Done when these hold for a damaged video: uploading the downloaded file puts it back without a second video, another file becomes a new one, and the message says so; a damaged thumbnail is made anew, also when the new picture has other bytes, and is shown and deleted like the first one, a thumbnail made while the final delete of its workspace runs leaves no file behind, a post whose marked file is back goes out without waiting for the daily task, and one whose file is damaged but not marked yet ends with `media_damaged` before that part is sent, on a network that takes uploads and on one that fetches by link; and one whose file is missing at the first attempt and back at the second goes out, while one whose file stays away ends with `media_damaged` after the last. An export with a damaged video holds everything else and lists that one. A cleared video whose file is there again isn't cleared any more. With an empty media folder `media_check` marks nothing and the system page says so, on a new server without media it says nothing, the parts that a rejected video left behind are gone after the look, a look that was stopped goes on where it was, one from before a restore starts anew, an evergreen post and a series whose file is missing while their next post is scheduled and back before it is due publish it, and when the file stays away that post fails with the usual notification and both go on, and while a long job, a conversion, an import by link and an export all run, a due post still goes out on time.

**Slice 2: clearing.** Three pull requests: first drafts, imports, the evergreen task, the series task and the feeds take their videos in one order; then the setting, the hourly task, "Keep" and the export; then what people see of it. Done when every row of [Every outcome](#every-outcome) about clearing without a copy has a test, one with two variants of which only one went out, one with a thumbnail that exists but doesn't open, one with a deleted post that is still marked evergreen, one whose only post was erased, one with an export that ends after the video was due, one with a database restored alone, one with a database from between the two steps of a clearing and an upload after it, where the file is damaged at the first look, a good one takes its place, and that one is still there after both jobs ran, one with a workspace closed until after a video was due and opened again, one closed in the middle of a run, one with a task that didn't run for 10 days in which a video would have come due, one with a setting that was changed an hour before those days, and one with a setting that was changed while publishing was paused; when a CSV import, the evergreen task, the series task, a feed's check and a person's request that use the same two videos in opposite order all go through; and when every row of [the list of events](#what-changes-whether-a-video-is-due) that has a lock and exists by then has two database tests with two open transactions, one for each side coming first.

**Slice 3: encrypted files.** The store, the key, the backup and import, the background job, the check for files nobody owns. Done when every row of the change-over table has a test, seeking in a video works in the browser, a file with one changed byte is never sent and a stream of it ends at the changed part, a plain file that was damaged before the change-over isn't encrypted and is listed, a good plain file that comes back after the change-over is encrypted and served, a workspace whose deletion is undone during it has all its files, one whose 7 days are over holds back the record until its files are gone, a file encrypted while its workspace or its logo is removed isn't left behind, a media folder brought back without a state file or with an older one is served again after a restart and after the daily check, a file with a changed header doesn't change the versions in the manifest, nothing is stored as done with an empty media folder or with a file that went missing a day ago or while a plain temporary file is left, a new server without media is done at the first run, a video that waits longer than a day for its conversion is still converted after the change-over, clearing a video while the job encrypts it leaves no file behind, a backup made before a new key version is restored with the old version there and refused without it, the app and the broker don't start without an old version, and with a key that is lost for good both a server that doesn't start and a backup come back with a new key, the database whole and the files listed as damaged, also when the newest of two versions is lost and when both are; and after a new version is added, only the app has to start again for a post with a new file to go out.

**Slice 4: the converter's container.** Done when the compose lint holds what it may reach, its rights and its limits, all video tests pass through it, and every row of [Every outcome of a conversion](#every-outcome-of-a-conversion) has a test, one with 20 short clips in a row and one with a second video that waits for a conversion of 15 minutes, during which the system page never says that the converter is away, one with 20 damaged thumbnails that one run makes anew, one with a video uploaded while the converter is stopped for 15 minutes and the app is restarted three times meanwhile, and one with a tool that runs too long; after a conversion, also a killed one, the next start finds an empty working volume; and a video tool that tries to stop its parent, to read its memory, to take the socket, to leave a file behind, to fill the disk and to run on is gone with its container before the next video is taken, and nothing it made was opened outside the app's image step.

**Slice 5: the server side of cold storage.** The scope, the two routes, the settings, the notice, the history of copies, "Only after a cold copy". Done when a key with `media:copy` gets 401 or 403 on every other route; neither a restricted key nor the sign-in of an agent can get that scope, also when the agent asks for it; a video without a confirmed copy is never cleared, however many days pass; withdrawing the only copy and clearing the video are tested against each other, each side coming first, and so are a confirmation and revoking its key with "Don't count these copies"; that button works for a key that was revoked before; a file that was `unavailable` is fetched and counts once it can be read again; after a restore from before a withdrawal that copy doesn't count until a person says yes; after a No the same program confirms the same posts anew and the number of completed posts is right; a program that lists posts but completes none, one that never ran, an expired key, one that nobody confirms after a restore, also from a backup made after an earlier notification, one whose owner was removed or lost the role, one revoked on purpose, and a second key that stops while the first is live but unused each bring the notification once; a second stop is told again, and so is a new key whose program never runs and a key confirmed after a restore whose program doesn't run any more; a server that was off for 10 days, a workspace that was closed for 6, a program that changes from 30 days to 1, a new workspace whose program runs every 30 days and gets its first post on day 3, a first key made after posts have waited for 6 days, a daily program that stops beside one that runs every 30 days, and one post that fails on every run while later ones with a file are completed bring none; when every post with a file fails while a text post is completed each week, it comes once; a post that failed on one channel is shown as waiting for that and is copied once the channel is canceled; a video that was cleared before its post was copied is copied once it is put back; deleting a copied video leaves its line in the history; and the history shows each confirmation with its time, key and files, also after a withdrawal.

**Slice 6: the copy program.** With its guide in en, sk and cs. Done when it passes against a test server that sends wrong sizes, types, hashes, names, links to another host, redirects and endless answers and refuses copies that are already there, without losing one of them, and when it has run for a week on Windows, macOS and Linux with a disk that was unplugged in between, and when its guide shows how to check the signed proof of a release.

Slices 1a, 1b and 2 free the space, so they don't wait for the rest.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| When is a post "out on all channels"? | once it is settled; a canceled destination doesn't hold the video back | nothing will be sent for it any more |
| Does a failed destination hold it back? | yes, until someone retries or cancels it | "Send again" needs the file |
| Is a post copied while one of its channels failed? | no, once someone retried or canceled that channel | it may still go out there, and a copy is made once |
| Does shortening the days clear at once? | after 24 hours at the earliest, not counting time the server was off | a wrong number can be corrected |
| Is each clearing audited? | yes, one row for each video | someone will ask where a file went |
| Is the workspace export encrypted now? | on the server yes, like other files; the download is a plain zip | this replaces the row in PRD-012 |
| Does a notification come when someone revoked the last key on purpose? | yes, one | the others may rely on the copies, and Kronaut doesn't have to guess why a key ended |
| Does a notification come when images are copied and only videos fail? | no, the settings page lists what waits | a full disk ends the whole run, and a changed address or changed files stop images too; that leaves little more than a filter in the customer's network |
| Does a notification come when one of two copy programs stops? | no, the settings page shows it | every post still gets a copy, and an old key nobody revoked would send false ones |
| Is a file on the customer's disk checked again later? | no | the program would have to read terabytes; the guide says to keep a second copy |
| Is Node needed on the customer's computer? | yes, at first | installers that Windows and macOS trust need paid certificates |

## Rollout

- Slices 2, 5 and 6 are off until someone turns them on. Slice 1a adds "Download", slice 1b `media_check` and the check before each publish. Slice 4 sends every new video through the converter; its release notes name the new container, its memory and that it starts as root with one right.
- Slice 3 changes files for good. Its release notes give this order: make a backup, `git pull`, run `init-secrets.sh`, which makes the first media key, copy the secrets to the safe place again, and only then build and start.

## Open questions

- **The program's name and where it is published.** It doesn't block slices 1a to 5.
