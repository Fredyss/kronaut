# API keys

## Sub-features

- Create a key: name, permissions (scopes), workspace-wide or restricted access, optional expiry and rate limit.
- The secret shows once, in a dialog with Copy and Done.
- Revoke a key after confirming. A key with `posts:schedule` also gets a standing-approval grant button.

## How a user gets there

- **Settings → API keys** (`/settings/api-keys`).

## Driving it

- Opens the create dialog, names the key, ticks **See posts** and creates it.
- Checks the one-time secret is shown, then closes it.
- Sees the key Active in the list, revokes it and sees it Revoked.

## Gotchas

- **Create key** stays disabled until the key has a name and at least one permission.
- A permission checkbox's name is its label followed by the scope id, such as `See posts posts:read`, so match it without `exact`.
- **Copy** needs clipboard permission in Playwright; the drive doesn't press it.
