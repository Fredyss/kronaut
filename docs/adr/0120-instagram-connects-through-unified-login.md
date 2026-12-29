# ADR-0120: Instagram connects through Meta's Unified Login

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, security, data model
- **Amends:** [ADR-0036](0036-provider-manifest-contract.md) and [ADR-0079](0079-credential-kinds.md) (whether a token can be renewed may differ between two credentials of one network), [ADR-0053](0053-multi-account-channel-connect.md) and [ADR-0067](0067-workspace-provider-apps.md) (which server app a connect picks), [ADR-0073](0073-provider-setup-guides.md) (what `auth.scopes` means for a login configuration), [ADR-0057](0057-meta-data-deletion-and-deauthorize-callbacks.md) (which channels a Meta callback covers), [ADR-0082](0082-declared-connect-path-and-registration.md) (a `client_secret` registration may also need a login configuration id)
- **Enforced by:** nothing yet

## Decision

New Instagram connections use the Instagram API with Unified Login. The network stays `instagram`, so channels, posts and history keep their place.

- **Network app:** a server app for Instagram is registered with the Meta app id, the Meta app secret and the id of its login configuration in Meta. The configuration id is not a secret and is stored beside the client id. An app with one is a Unified app; an app without one is an old-login app. From the release in which the setup guide moves to Unified Login, no new old-login app can be registered.
- **Repairing and replacing an app:** registering a client id that is already there, of either sort, replaces its secret in place and makes it active again, so its channels stay bound to it. A Unified app's configuration id is replaced when one is given and kept when not. A repair never changes the sort: a configuration id given for an old-login app is refused. A repair is also refused while another app of the same sort is live. A command disables an app, which is how an operator retires one for another Meta app; its channels then need reconnecting.
- **One Meta app for two networks:** Facebook and Instagram keep an app each, also with the same Meta app id. The same repair works for Facebook, and when a secret is replaced on one, the command says that the other still holds the old one.
- **Permissions:** the login configuration in Meta holds them, so the request sends its id and no `scope`. The manifest's `auth.scopes` lists what the configuration must contain, and the guide shows that list. The old login keeps its own list beside it for as long as it exists.
- **Which app a connect picks:** once a Unified app has ever been registered, also a disabled one, only the live Unified app. If there is none or it is misconfigured, the connect fails with `app_config` and never falls back to the old login. Only before the first one does a connect use the active old-login app, so an installation that upgrades keeps working until its operator registers a Unified app. There is at most one live app of each sort, and both may be live at once.
- **Channels connected before** keep publishing and renewing their token through the old login and their old app. Connecting the same account again moves its channel to Unified Login, with its posts and history, because Meta's migration guide says both logins give the account the same id. A connect through the old login never replaces a Unified credential, also when it started before the first Unified app was registered. Nothing moves by itself, because an old token can't be turned into a new one.
- **Posts under way when a channel moves:** a container made through the old login and not sent yet is dropped and made again through the new one. A send still being verified is checked with the new token. If that can't tell whether the post is live, it ends `unconfirmed` and is never sent again by itself.
- **A credential says which login made it,** and every call follows that: address, account path, signing and renewal. Its kind stays `oauth`. A new credential is never sent to `graph.instagram.com`, nor an old one to `graph.facebook.com`.
- **Token:** a 60-day token that Kronaut renews is preferred, because a leaked one ends by itself. Meta documents a renewal for expiring system user tokens but doesn't say whether it covers the kind this login gives. The build tests that on a real app. If it works, Kronaut renews and the setup guide asks for the 60-day token. If not, the guide asks for one that doesn't expire, and a channel with an expiring one gets the usual notice 7 days ahead and publishes until the token ends.
- **Signed calls:** every call with a new token carries `appsecret_proof`. A call that Meta refuses because of its proof counts as `app_config`, for Facebook too: the app is marked misconfigured and its posts are blocked until the repair, not failed for good. The build checks which error Meta gives. With "Require App Secret" on in Meta, a leaked token is no use without the app secret. The guide recommends that switch only for a Meta app that no old-login channel uses, and only once a test on a real app shows that every call Kronaut makes through it still works, Facebook's video upload included.
- **One login may return several accounts.** Each becomes a channel, as in ADR-0053. Disconnecting one works as for other networks: Kronaut's copy of the token is purged after the usual time, and nothing is revoked at Meta, because the grant may still serve the other channels.
- **Meta's callbacks:** a request counts if the secret of any live app of the network it arrived at signed it. Of the channels that ADR-0057 matches by the person's id, it covers those connected through an app with that client id, also on the other network when Instagram and Facebook share one Meta app, and no others. So the old app's callback never touches a channel that has moved. The stored request records the app that signed it.

## Why

Meta calls the old login legacy and adds features only to Unified Login. Its migration guide says newly created apps can't set up the old one, though some still can. Meta has announced no end date. App Review is granted per permission and the two logins use different permissions, so moving before the first review avoids doing it twice.

## Rejected

- **Stay on the old login until Meta ends it.** Operators with a new Meta app may not be able to connect Instagram, and every customer who joins until then would have to reconnect later.
- **A second network beside `instagram`.** The same account would be two channels, and its scheduled posts would stay on the old one.
- **Offer both logins to choose from.** Two setup guides and two reviews for one result.
- **Switch the old login off at once.** It stops channels that work.

## Known limits

- Each customer needs a Meta business portfolio that holds their Instagram account, and Kronaut's Meta app must belong to one too. The old login needs neither.
- Meta doesn't document which id its callbacks carry for this login. Kronaut stores the app-scoped `id` that `/me` returns for the new token. The build tests removal and deletion on a real app before the guide moves to Unified Login, and that both logins give the same account id. If the id matches nothing, the guide doesn't move until deletion requests work another way.
- After its last channel is disconnected, the customer's grant stays valid at Meta until they remove Kronaut in their business settings. The disconnect dialog tells them where.

## Revisit when

- Meta announces an end date for the old login: old-login channels then get a notice, and the old path is removed.
- The real-app test showed no renewal, and Meta documents one for this login's tokens.
