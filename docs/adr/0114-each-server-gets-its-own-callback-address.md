# ADR-0114: Each server gets its own callback address

- **Status:** Accepted
- **Date:** 2026-12-24
- **Deciders:** Frederik Schlentc
- **Area:** Providers, security
- **Amends:** [ADR-0051](0051-per-instance-oauth-apps.md) (its redirect URI, "fixed `${KRONAUT_PUBLIC_URL}/v1/oauth/<provider>/callback`") and [ADR-0053](0053-multi-account-channel-connect.md) (the same address, for instance-scoped providers only)
- **Enforced by:** `apps/server/src/access/channels/connect-mixup.db.test.ts`, which connects through two fake servers, one of which passes the person on to the other

## Decision

**A provider whose apps are per server (`auth.instanceScoped`, today Mastodon) has one callback address per server. The address names the server, and a connect finishes only on the address of the server it was started for.**

- Kronaut compares the two before it sends the code anywhere. A difference uses the started connect up and ends in `state_invalid`.
- An instance-scoped provider has no callback address without a server.
- Every other provider keeps its one address.

## Why

A person types the name of any server, and all servers sent people back to one address. Kronaut therefore couldn't tell which server had answered. A hostile server could pass a person on to an honest one and receive the honest server's code, and with it the person's account could be connected in someone else's workspace. PKCE doesn't stop this, because the one who prepares the link chooses the challenge. Binding the callback to the session doesn't either, because both people finish in their own session.

A server compares the address with the one Kronaut's app was registered with there, so a hostile server can't choose it for a code that an honest server issues to that app. A hostile server can still register an app of its own at the honest one. The code it gets that way belongs to its own app, so it connects nothing in Kronaut.

What follows from it:

- The next connect to each server registers a new app there, since an app is only reused for the address it was registered with (ADR-0051). It counts once per server towards the workspace's hourly limit.
- Channels stay connected and keep the app they were connected with. A connect that is open during the upgrade fails once.
- No schema change, and nothing to set up for the operator.

## Rejected

- Only checking `iss` in the callback (RFC 9207). [Mastodon's documentation](../reference/provider-facts.md), read on 2026-12-24, names neither the parameter nor the metadata field that announces it, so Kronaut couldn't rely on it.
- A short id in the address instead of the server's name. It hides nothing, since the server knows its own name.
- Still accepting the shared address for apps registered before. Those apps stay valid at their servers, so the way around the check would stay open for as long as they exist.

## Revisit when

Mastodon announces `iss`, or a server of this kind refuses an address with a path of its own.
