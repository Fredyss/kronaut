# ADR-0121: Network setup guides have their own settings page

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, admin UI
- **Amends:** [ADR-0073](0073-provider-setup-guides.md): its "Place" bullet, and where the line for an empty `KRONAUT_INSTANCE_ADMINS` can also appear. Everything else in it stands.

## Decision

The setup guides move from the System page to their own entry in the settings menu:

- **Settings → Networks** lists every provider that takes a server app, with the status of that app.
- **Each network has its own page** with its guide. That page also says whether a workspace may bring its own app, and links to Own apps.
- **The add-channel dialog links to these pages.** An instance admin gets a link on every network that isn't set up. Another owner or admin gets a link only where the workspace can bring its own app or bot; for the rest the dialog says to ask the person who runs the server. While `KRONAUT_INSTANCE_ADMINS` is empty, it links to the public self-hosting guide.

Who sees the guides doesn't change: only an instance admin, through the same route and the same `instance:read` gate. The dialog shows no server app status beyond what it showed before: which networks can be connected now.

## Why

The guides sat at the bottom of a page about server health, and nothing led there from the place where people notice that a network is missing. The maintainer, who runs a server, didn't find them.

## Rejected

- **Only link to the section on the System page:** the menu would still not say where networks are set up.
- **Show the guides to every owner:** they show how the server is configured, and only the person who runs it can follow them.

## Revisit when

Owners can register a server app in the browser, or a hosted mode needs guides for workspaces.
