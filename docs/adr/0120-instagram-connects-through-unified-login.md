# ADR-0120: Instagram connects through Meta's Unified Login

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Frederik Schlentc
- **Area:** Providers, security, data model
- **Amends:** [ADR-0036](0036-provider-manifest-contract.md) and [ADR-0079](0079-credential-kinds.md) (whether a token can be renewed may differ between two credentials of one network), [ADR-0053](0053-multi-account-channel-connect.md) and [ADR-0067](0067-workspace-provider-apps.md) (which server app a connect picks, and which returned accounts it saves before the switch), [ADR-0073](0073-provider-setup-guides.md) (what `auth.scopes` means for a login configuration, and that the old login keeps its own list until it is removed), [ADR-0057](0057-meta-data-deletion-and-deauthorize-callbacks.md) (which channels a Meta callback covers, and which apps' signatures count), [ADR-0082](0082-declared-connect-path-and-registration.md) (a `client_secret` registration may also need a login configuration id)
- **Enforced by:** nothing yet

## Decision

New Instagram connections use the Instagram API with Unified Login. The network stays `instagram`, so a channel keeps its place, its posts and its history.

- **Two sorts of app.** A server app for Instagram with a login configuration id is a Unified app: Meta app id, Meta app secret and that id, which is no secret. One without it is an old-login app. Live means not disabled, as in ADR-0067, so a broken app is still live and a connect through it fails with `app_config`. From the release in which the setup guide moves, no new old-login app can be registered.
- **Registering is not switching.** An installation without a live old-login app uses its Unified app at once, and that counts as the switch. One with both keeps connecting through the old login until the operator switches over, so customers aren't cut off while Meta reviews the new app. Before that, only instance admins can connect through the Unified app, to test it and show it to Meta. A channel already bound to it is the exception: its own workspace reconnects it through that app, and such a reconnect saves only accounts already bound to that app there; it moves and adds no other. The switch is stored as a fact and never undone, whichever apps are live later. After it, no connect falls back to the old login, whatever state the Unified app is in: it fails with `app_config`.
- **Channels connected before** keep publishing and renewing through the old login. Connecting the account again through the Unified app moves the channel. A test connect that would move one before the switch says so first. A connect through the old login never moves a channel back while the Unified app it is bound to is live. Only before the switch, once that app is retired, can the channel return to the old login, so a failed test leaves no channel stranded.
- **Moving a channel never causes a second post.** Once a send is recorded, its container is checked first, never just made again; if the new token can't settle it, the post ends `unconfirmed`. After any move, in either direction or between two apps, a check may confirm a post. It may prove one absent only for a kind of move where a test on a real app shows that the token now in use reads the true state of such a container. The kind of move runs from the app that made the container to the app of the token now in use, however many moves lie between. Then an absent post follows the pipeline's normal rule. A container with no recorded send may be made again.
- **The credential decides.** It says which login made it, and address, account path, signing and renewal follow from that. Its kind stays `oauth`.
- **Token:** a 60-day token that Kronaut renews, if a test on a real app shows that Meta renews this kind. Otherwise one that doesn't expire.
- **Signed calls:** every call with a new token carries `appsecret_proof`. A refused proof is a fault of the app, `app_config`, for Facebook too, with the outcomes the pipeline gives that error before and after a public send. The guide recommends "Require App Secret" in Meta only for a Meta app no old-login channel uses, once a test on a real app shows that every call Kronaut makes still works.
- **Permissions** live in the login configuration, so the request sends no `scope`. The manifest declares one list per login: `auth.scopes` says what the configuration must contain, and the old login builds its request from its own list until it is removed.
- **Several accounts:** one login may return several, each a channel, as in ADR-0053. Disconnecting one revokes nothing at Meta, because the grant may serve the others.
- **Meta's callbacks:** an app here is a client id, so Facebook and Instagram count as one when they share a Meta app id, and an old-login app is its own. A request signed with the app's current secret is accepted at the address of either network, also when the app is retired. Of the channels ADR-0057 matches, it covers those bound to that app, on both networks, and no others. An app has one current secret, on both networks, so a leaked one stops counting with the first repair.
- **Repair and retire:** the operator can replace an app's secret and configuration id without its channels losing it, and can retire an app. A new secret replaces the old one on both networks that use the client id, so a wrong one shows up on both. Registering a retired app's id again, of either sort and also after the switch, brings the same app back as the same sort, with the channels still bound to it. An app is registered or brought back only while no other app of its sort is live, so a connect never has two of one sort to choose from. Until then its channels stop unless they are connected again, and the command says how many there are. An old-login app can't be retired before the switch while a Unified app is live, so retiring never switches customers over by accident. A repair never turns one sort of app into the other while channels use it. How the commands do this, and how an upgrade settles an installation that already has two live apps, belongs to the build spec.

## Why

Meta calls the old login legacy and adds features only to Unified Login. Its migration guide says newly created apps can't set up the old one, though some still can. Meta has announced no end date. App Review is granted per permission and the two logins use different permissions, so moving before the first review avoids doing it twice.

## Rejected

- **Stay on the old login until Meta ends it.** Operators with a new Meta app may not be able to connect Instagram, and every customer who joins until then would have to reconnect later.
- **A second network beside `instagram`.** The same account would be two channels, and its scheduled posts would stay on the old one.
- **Offer both logins to choose from.** Two setup guides and two reviews for one result.
- **Switch the old login off at once.** It stops channels that work.

## Known limits

- Each customer needs a Meta business portfolio that holds their Instagram account, and Kronaut's Meta app must belong to one too. The old login doesn't need one from the customer.
- Meta doesn't document which id its callbacks carry for this login. Kronaut stores the app-scoped `id` that `/me` returns for the new token. Which secret signs the callbacks of the old login is undocumented too. Before the guide moves to Unified Login, the build tests on a real app that removal and deletion reach a channel on each login, with both logins under one Meta app, that both logins give the same account id, as Meta's migration guide says, that the new token reads the state of an old container, and that posts published through the old login can still be read and commented on. If the account ids differ, the guide doesn't move and this decision is reopened. If the posts can't be reached, their numbers stop at the last reading and a waiting first comment fails with a clear reason; the setup guide says so before the switch. If a callback of either login isn't accepted or finds no channel, the guide doesn't move until deletion requests work another way.
- After its last channel is disconnected, the customer's grant stays valid at Meta until they remove Kronaut in their business settings. The disconnect dialog tells them where.

## Revisit when

- Meta announces an end date for the old login: old-login channels then get a notice, and the old path is removed.
- The real-app test showed no renewal, and Meta documents one for this login's tokens.
