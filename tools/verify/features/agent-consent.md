# Agent consent

## Sub-features

- The consent page an agent opens when it signs in to Kronaut (OAuth): app name, verified host or a not-verified notice, where the person goes back to, the workspace, the permissions to grant and an optional restriction to brands and channels.
- `posts:read` is always granted and locked on; the server pre-checks the safe permissions the app asked for.
- A loopback redirect (an app on this computer) gets a warning.
- A request with no safe way back to the app (unknown app, unregistered redirect, foreign resource, missing fields, no right to connect agents) shows an error page and never redirects.
- **Connected agents** on Settings → API keys lists live agent grants with who connected them, their permissions and last use, and revokes them.

## How a user gets there

- The agent opens `/agent-auth/authorize?...` after reading the workspace's MCP discovery documents; the person signs in first if needed.
- **Settings → API keys** (`/settings/api-keys`) for Connected agents.

## Driving it

- Registers an app through `/v1/agent-auth/register`, opens its consent page and checks the not-verified notice and the locked `posts:read`.
- Allows it, catches the redirect to the app with `page.route`, checks `state` came back unchanged and redeems the code at `/v1/agent-auth/token`.
- Sees the agent under Connected agents, revokes it and sees it gone.
- Opens the page for an app with a loopback redirect and checks the warning.
- Opens the page for an unknown app and checks the error page.

## Gotchas

- The app's redirect host (`chat.example.test`) doesn't resolve; the drive must route it before pressing Allow.
- The `state` is a long run of digits on purpose: the page must hand it back byte for byte, not as a JSON number.
- A connected agent only shows once its code is redeemed; a code alone creates no grant.
