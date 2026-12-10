# Channel connect

## Sub-features

- The channel list with each channel's network, handle and status.
- **Add channel** opens a dialog with one tile per network. A tile is disabled until the instance has an app for that network.
- Bluesky asks for an optional handle before it connects.

## How a user gets there

- **Channels** in the main navigation (`/channels`).

## Driving it

- Sees the seeded Bluesky channel as Active.
- Opens the add dialog and picks Bluesky.
- Enters a handle, then goes back to all networks.

## Gotchas

- This drive proves the list and the dialog, not the connect itself: a broken OAuth start would still pass it.
- Connecting can't finish here. The server resolves the handle and starts OAuth with the network over the internet, then the browser leaves for the network's own sign-in page. The drive stops before that submit.
- Egress refuses loopback and plain `http`, so a fake local network can't stand in.
- Only Bluesky (the seed registers its app) and Mastodon (apps are registered on demand) have enabled tiles; Telegram and the Discord bot need a workspace app first.
