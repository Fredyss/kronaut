# Workspace deletion

## Sub-features

- An owner deletes the workspace: a dialog says what happens, offers an export and asks for the workspace's name.
- The account page lists each closed workspace of an owner with the date it is deleted after, and undoes the deletion.
- Someone without an open workspace gets a page that says so and leads to the account settings.

## How a user gets there

- **Settings › Workspace data** (`/settings/workspace-data`), as an owner, for the deletion.
- **Settings › Account** (`/settings/account`), for the undo.

## Driving it

- Opens the dialog and checks that the button waits for a name.
- Types the name and lands on the account page with the workspace closed.
- Opens the calendar and finds the page without a workspace.
- Undoes the deletion and reads how many posts stay canceled.

## Gotchas

- The drives share one workspace, and closing it cancels its scheduled posts and pauses its feeds. So the drive answers the deletion, the undo and the changed `/v1/me` in the browser, and the server's workspace stays open.
- What the server does is covered by `apps/server/src/actors/workspace-deletion/*.db.test.ts`.
