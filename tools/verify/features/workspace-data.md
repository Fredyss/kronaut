# Workspace data

## Sub-features

- An owner makes an export of the workspace, sees its state, downloads it and deletes it.
- Making and downloading need a password confirmed within the last 10 minutes; a download always asks for it.
- A failed export says why and offers another try. Nobody but an owner sees the page's content or its link.

## How a user gets there

- **Settings › Workspace data** (`/settings/workspace-data`), as an owner.

## Driving it

- Opens the page from the settings navigation, against the real server.
- Shows a ready, a failed and an expired export.
- Starts the download of the ready one after the password dialog.
- Opens the delete question and keeps the export.

## Gotchas

- No worker runs in the verify instance, so an export made there stays "Being made" and blocks the next one. The drive therefore makes none: from the second step on it answers the list and the password check with `page.route`. The file itself can't be answered that way, so the drive only checks which address the download asks for.
- What the server does with an export is covered by `apps/server/src/actors/workspace-export/*.db.test.ts`.
