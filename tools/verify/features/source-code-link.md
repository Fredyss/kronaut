# Source code link

## Sub-features

- The **Source code** link below the settings sections, shown to every signed-in member. It opens the address the server names in `/v1/me` (`sourceUrl`, set by `KRONAUT_SOURCE_URL`).

## How a user gets there

- Any settings page, for example **Settings → Account** (`/settings/account`).

## Driving it

- Opens Settings → Account and sees the link pointing at the upstream repository.

## Gotchas

- The verify instance doesn't set `KRONAUT_SOURCE_URL`, so the link shows the default address.
- The link opens in a new tab; the drive checks its address and doesn't follow it.
