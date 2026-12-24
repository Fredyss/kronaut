# Group preset

## Sub-features

- A starter text for an account group, picked from the workspace's saved texts.
- Settings per channel in the group: Pinterest board, YouTube visibility and audience, Discord switches.

## How a user gets there

- **Settings → Groups** (`/settings/groups`), then **Preset** on a group's row. Owners and admins only.

## Driving it

- Creates a saved text and a group with the seeded channel through the API, then opens the group's preset.
- Picks the saved text, reloads and sees it still picked.
- Deletes the group and the text at the end.

## Gotchas

- The seeded channel is Bluesky, which has no preset settings, so the dialog says that no channel has any.
- The dialog has no save button: each change saves at once and says "Preset saved" inside the dialog, not in a toast.
