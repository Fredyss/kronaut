# ADR-0121: Network setup guides have their own settings page

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, admin UI
- **Amends:** [ADR-0073](0073-provider-setup-guides.md): its "Place" bullet, and where the line for an empty `KRONAUT_INSTANCE_ADMINS` can also appear. Everything else in it stands.
- **Enforced by:** `apps/web/src/pages/channels-page/network-setup.test.tsx` (where the dialog links) and `apps/web/src/lists/system/provider-apps/networks-page.test.tsx` (only an instance admin opens the pages), both added with the build

## Decision

The setup guides move from the System page to their own entry in the settings menu:

- **Settings → Networks** lists every provider that takes a server app, with the status of that app.
- **Each network has its own page** with its guide. That page also says whether a workspace may bring its own app, and links to Own apps.
- **The add-channel dialog links every network that isn't set up to the steps its reader can do.** The first rule that fits wins:
  1. A network that takes only a workspace's bot (Telegram) links to Own apps.
  2. A network whose own app in this workspace needs fixing links to Own apps, because a server app can't replace it there.
  3. For an instance admin, the network links to its guide.
  4. A network where the workspace can bring its own app (X) links to Own apps.
  5. Any other network has no link. The dialog says to ask the person who runs the server or, while `KRONAUT_INSTANCE_ADMINS` is empty, links once to the public self-hosting guide.

Who sees the guides doesn't change: only an instance admin, through the same route and the same `instance:read` gate. The dialog shows no server app status beyond what it showed before: which networks can be connected now.

## Why

The guides sat at the bottom of a page about server health, and nothing led there from the place where people notice that a network is missing. The maintainer, who runs a server, didn't find them.

## Rejected

- **Only link to the section on the System page:** the menu would still not say where networks are set up.
- **Show the guides to every owner:** they show how the server is configured, and only the person who runs it can follow them.

## Revisit when

Owners can register a server app in the browser, or a hosted mode needs guides for workspaces.
