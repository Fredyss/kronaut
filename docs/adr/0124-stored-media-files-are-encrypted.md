# ADR-0124: Stored media files are encrypted

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0054](0054-video-pipeline.md) (where a video is converted), [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (its entry-point list), [ADR-0095](0095-credential-broker.md) (the broker also gets the media key, to upload files to networks)
- **Enforced by:** nothing yet. Planned with the build ([PRD-020](../specs/PRD-020-storage-after-publishing.md)): tests that a changed, swapped or moved part never opens and a cut file fails at once, a structure rule that only the store in `packages/media` touches stored files, and a compose lint on who gets the media key and what the converter may reach.

## Decision

Kronaut encrypts every media file it keeps: originals, thumbnails, brand logos, the parts of an unfinished upload and the workspace export.

- **One key of its own, the media key,** a file for each version in a folder of its own among the secrets. It isn't derived from `KRONAUT_SECRET` or a KEK, and it never lies in the media folder, the database or a backup.
- **AES-256-GCM in parts.** Each file has its own key, derived from the media key, a random salt and what the file is: its storage key, or the upload and number of a part, or the id of an export. Each part is bound to its place, and the last one is marked and checked whenever a file is opened. So a file that was cut short or swapped for another one doesn't open at all, and a part that was changed or moved never does: the stream ends there. Before a file is published, all of it is checked. Reading a range opens only the parts it needs.
- **Hashes don't change.** Approvals and storage keys keep using the SHA-256 of the plain file.
- **Who gets the key:** the processes that read or write media, which are the app, the media server and the broker, and `cli`. The backup copies the encrypted files without it.
- **A wrong or missing key stops the start.** The database and each backup's manifest keep a fingerprint of each key version, so a newly made key can never quietly take the place of a lost one. An import checks them before it restores anything.
- **Key versions are never removed.** A new one is added beside the old ones, new files use it, and the old files are moved to it. The old versions stay in the secrets for good, because a kept backup may need them. Kronaut doesn't start while one is missing, and refuses a backup that names one that is missing.
- **Losing the key loses the files, never the database.** An operator can say that a version is lost for good, on the server or when restoring a backup. Kronaut then starts with a new key and lists the files that don't open as damaged. The key belongs in the operator's copy of the secrets, like the KEK. The guide, the script that makes the key and the system page say so.
- **Files from before are encrypted in the background.** Each one is first compared with the hash in its row. One that differs is never encrypted, because it would then pass for a good file; it is listed as damaged. Until that is finished, a plain file is still read. After that, nobody is served or sent one. A good one that turns up later, from an old backup or a disk that was away, is compared with its row and encrypted before it is used.
- **Videos are read and converted in a container of their own,** without secrets, database or network. The app itself never parses an uploaded video or the result, and it treats what comes back as untrusted. The container takes one video and ends. Inside it the video tools run without any rights and as another user than the process that takes the video, so nothing planted in one video can wait there for the next. Only for that does the container start as root, with the one right to change users; no other Kronaut container does. A plain copy lies on its working volume only while the conversion runs or, after a crash, until it starts again, because the converter has to jump back and forth in the file.

**Four entry points** join ADR-0056's list, the first three for `kronaut_app`, the last for `kronaut_operator`:

| Function | Purpose |
|---|---|
| `record_media_key` | Stores the fingerprint of a media key version. It never changes one that is stored. |
| `record_media_encrypted` | Stores the newest key version that every file has reached, apart from those listed as damaged. It never goes back to an older one. Only an import and `forget_media_key` empty it. |
| `unowned_media_keys` | Takes up to 1000 storage keys and returns those that no workspace's row names, closed workspaces included. So a file nobody owns can be removed without one workspace seeing another's files. A storage key can't be guessed. While publishing is paused it returns nothing. |
| `forget_media_key` | Drops the stored fingerprint of a key version that is lost for good, and empties what `record_media_encrypted` stored, so every file is looked at again. Only the command line tool calls it. |

**The database isn't covered.** Texts, names and email addresses are searched, sorted and checked there. They are protected by an encrypted disk, which the self-hosting guide recommends to anyone who hosts for customers.

## Why

Whoever copies the media folder today can open it, posts that aren't published yet included. The same would hold for storage at another company later.

A file format and a key that is lost for good can't be changed cheaply once customers' files depend on them.

## What it doesn't cover

- **A taken-over server.** Kronaut has to open a file to publish it, so whoever controls the running app can read files too.
- **A copy of the whole disk that includes the secrets.** Only an encrypted disk helps there.

## Rejected

- **Only an encrypted disk.** It protects a disk that is switched off, not a folder copied from a running server, and it can't come along to storage elsewhere.
- **One encrypted block per file.** Playing or uploading one piece of a video would mean reading all of it.
- **A key derived from `KRONAUT_SECRET`.** Changing that secret after a leak would lose every file.
- **Encrypting each text column.** It breaks search and the database's own checks, and the running app would need the key all the same.
- **A key per workspace.** The keys would lie in one place and be readable by the same processes. Revisit it with customers who bring their own key.

## Revisit when

Media moves to storage outside the server, or a customer wants to hold the key.
