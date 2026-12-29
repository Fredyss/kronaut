# Channel connect

## Sub-features

- The channel list with each channel's network, handle and status.
- **Add channel** opens a dialog with one tile per network, in two groups: ready to connect, and not set up yet. A network that isn't set up links to its setup steps when the reader can do them; otherwise its tile is disabled and the dialog says whom to ask.
- **Settings → Networks** lists each network with its state, and each has its own page with the setup guide. Only instance admins see it.
- Bluesky asks for an optional handle before it connects.

## How a user gets there

- **Channels** in the main navigation (`/channels`).
- **Settings → Networks** (`/settings/networks`), as an instance admin.

## Driving it

- Sees the seeded Bluesky channel as Active.
- Opens the add dialog and picks Bluesky.
- Enters a handle, then goes back to all networks.
- Opens Instagram's setup guide from the dialog, then the list of networks.

## Gotchas

- This drive proves the list and the dialog, not the connect itself: a broken OAuth start would still pass it.
- Connecting can't finish here. The server resolves the handle and starts OAuth with the network over the internet, then the browser leaves for the network's own sign-in page. The drive stops before that submit.
- Egress refuses loopback and plain `http`, so a fake local network can't stand in.
- Only Bluesky (the seed registers its app) and Mastodon (apps are registered on demand) are ready to connect; Telegram needs a workspace's bot first, every other network a server app.
- The seeded owner is the instance admin. The person with the authenticator app isn't, so they see the dialog without the guide links.
