# Group preset

## Sub-features

- A starter text for an account group, picked from the workspace's saved texts.
- Settings per channel in the group: Pinterest board, YouTube visibility and audience, Discord switches.
- In a new post, adding the group fills in the starter text and the settings; over written text the composer asks first.

## How a user gets there

- **Settings → Groups** (`/settings/groups`), then **Preset** on a group's row. Owners and admins only.
- **New post** (`/compose`), then the group's chip below the channels.

## Driving it

- Creates a saved text and a group with the seeded channel through the API, then opens the group's preset.
- Picks the saved text, reloads and sees it still picked.
- Opens a new post, adds the group and sees the starter text; then writes other text, adds the group again and picks **Replace**.
- Deletes the group and the text at the end.

## Gotchas

- The seeded channel is Bluesky, which has no preset settings, so the dialog says that no channel has any, and the drive checks only the text in the composer.
- The dialog has no save button: each change saves at once and says "Preset saved" inside the dialog, not in a toast.
