# PRD-019: Instagram through Unified Login

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-29

## Goal

This builds [ADR-0120](../adr/0120-instagram-connects-through-unified-login.md): new Instagram connections use the login Meta recommends, and channels connected before keep working until someone connects them again.

When it is done:

- an operator registers a Meta app with a login configuration, tests it, and switches over when Meta has approved it;
- a customer connects through Meta's dialog and gets one channel for each Instagram account they allow;
- moving a channel to the new login never sends a post twice;
- the setup guide describes only the new login.

## Scope

**In:** registering, repairing, retiring and switching apps; connecting, publishing, checking, renewing and reading numbers through the new login; Meta's callbacks for both logins; the tests on a real app; the guide and the docs.

**Out (non-goals):**

- Messages, ads and webhooks from Meta.
- Moving existing channels without their owner. Only a new connect gives Kronaut the new token.
- Removing the old login. ADR-0120 waits for Meta's end date.
- Threads. It has its own app and its own login, and nothing here changes it.

## Before the build

| What | Why |
| --- | --- |
| PRD-010 slices 3 and 4 on `main` | They move connecting, network apps, Meta's callbacks and publishing into the broker, so this plan is built on top of them |
| No slice of PRD-010 open, whichever it is, while a slice here is open | PRD-010 keeps `packages/providers` and `steps/publish` to itself while one of its slices is open, and every slice here touches one of the two |
| The migration of [ADR-0117](../adr/0117-the-operator-role-records-what-it-changes.md) on `main` | It lets the operator's role write the event of a retirement |
| [ADR-0122](../adr/0122-three-functions-for-metas-apps.md) on `main` | It lists the three new `SECURITY DEFINER` functions under [Data](#data) and the new condition of `sweep_expiring_credentials`. [ADR-0056](../adr/0056-least-privilege-global-tables-third-revision.md) allows no other |

Where this plan says "the server" for connecting, apps, callbacks, publishing, checking and renewing, that is the broker. The columns below that steer a secret are guarded as PRD-010 says: only the operator writes them on an instance app.

## Terms

- **Unified app** and **old-login app:** as in ADR-0120. A row with a login configuration id is a Unified app. The sort is fixed while a channel is bound to the row, also a disconnected one, and a Unified app never becomes an old-login app.
- **Same app:** the same client id. The Facebook row and the Unified Instagram row with one Meta app id are one app. An old-login app has an Instagram app id and is its own. One registered by mistake with a Meta app id, because `--config-id` was forgotten, counts as the same app as the Facebook row with that id.
- **Live:** not `disabled`. **Retired:** `disabled`.
- **Switched:** the instance has the lasting fact `unified_login_since`.
- **Maker:** the app, and with it the login, whose token made a container, a carousel's children or a post.

The Glossary doesn't change: people read "network app" and "server app" as today.

## What Meta says

Read on 2026-12-29 as summaries of Meta's pages. The overview and the authentication page of Unified Login could not be opened, so slice 2 reads them first and corrects `docs/reference/provider-facts.md`.

| Step | Meta's documentation |
| --- | --- |
| Dialog | `https://www.facebook.com/dialog/oauth` with `client_id`, `config_id`, `redirect_uri`, `response_type=code`; `prompt=login` shows both ways to log in |
| Exchange | `GET graph.facebook.com/<version>/oauth/access_token` with `client_id`, `client_secret`, `code`. The page names no `redirect_uri` |
| Token | Business Integration System User token. It never expires by default, and a configuration can choose another expiry |
| Person | `GET /me?fields=client_business_id` also returns the app-scoped `id` |
| Accounts | `GET /me/assigned_instagram_accounts?fields=id,username`, paged. The `id` equals `user_id` of the old login |
| Renewal | Documented for system user tokens (`fb_exchange_token` with `set_token_expires_in_60_days`), and not mentioned for this kind |
| Permissions | All or none are granted. "Create new configuration" makes one from a template with six; "Edit permissions" changes them afterwards. `instagram_basic` and `instagram_manage_messages` are required |

## Apps

### Commands

All run as `kronaut provider-app …` and need the operator's login, like the others.

| Command | Does |
| --- | --- |
| `register instagram --client-id <meta app id> --config-id <id>` | Registers a Unified app, with the Meta app secret on stdin |
| `replace-secret <network> [--client-id <id>]` | As today. For Facebook and Instagram, `--client-id` is needed when more than one app is live |
| `remove <network> [--client-id <id>]` | As today. For Facebook and Instagram, `--client-id` is needed when more than one app is live |
| `replace-config instagram --config-id <id>` | Changes the configuration id of the live Unified app. No secret is asked for |
| `switch-login instagram --yes` | Switches over. Without `--yes` it says what will happen and that it can't be undone, and changes nothing |
| `retire <network> --client-id <id> --yes` | Retires an app of Facebook or Instagram. Without `--yes` it says how many channels would stop, and changes nothing |

Commands and the saving of a connect hold the same advisory lock: a command exclusively, a connect shared. An app of both networks takes the locks in alphabetical order. So a connect never saves against an app or a switch that changed underneath it.

### Every outcome of a command

| Event | Outcome |
| --- | --- |
| Unified app registered, no live old-login app | registered and switched, in one transaction. The command says so |
| Unified app registered beside a live old-login app | registered, not switched. The command names the next steps |
| Unified app registered while two old-login apps are live | refused: retire one first. This settles an upgraded installation, see [Upgrading](#upgrading) |
| A Facebook or Instagram app registered while another of its sort is live, also a broken one | refused, naming the live one. Other networks keep today's rule, because they have no `retire` |
| The client id is retired, same sort, no other of its sort live | comes back `active` with the secret given, and for a Unified app the configuration id given. Its channels are still bound to it. A Unified app that comes back with no live old-login app also switches, as a new one does |
| The client id exists as a Unified app, and `--config-id` is missing | refused: the command asks for `--config-id` |
| The client id exists as an old-login app, `--config-id` is given, and a channel is bound to it, also a disconnected one | refused |
| The same, and no channel is bound, for example after a forgotten `--config-id` | the row becomes a Unified app and takes the configuration id and the secret given, under the rules for a new app |
| An old-login app with a new client id, once the guide has moved (slice 4) | refused, pointing at the guide. A retired one still comes back |
| The same Meta app id is registered for the other network | the secret given becomes the secret of both rows. The other row keeps its status, and so it does when a retired app comes back |
| `replace-secret` | the secret changes in every row of that app, retired ones too. Live rows become `active` and their open incident closes. Retired rows stay retired |
| `replace-secret` for a broken app of Facebook or Instagram while another of its sort is `active` | refused: retire one of them first. Two active apps would stop every connect |
| `replace-secret --client-id` names a retired app | the same: the leaked secret stops counting for callbacks, and the app stays retired |
| A call made with the old secret is refused after the replacement, with an error Kronaut knows as a refused secret | the app isn't marked broken: `flagApp` compares the secret's version it used with the current one. The call counts as `transient` before a public send and as unclear on one |
| `switch-login` with an `active` Unified app | switched |
| `switch-login` once switched, whatever state the app is in | changes nothing and succeeds |
| `switch-login`, not switched, with none or a broken one | refused |
| `switch-login`, or a registration that switches, before the server's first start | refused, nothing is stored: start the server first |
| `retire` of an old-login app, not switched, a Unified app live | refused: switch over first, or retire the Unified app |
| `remove` of an app no channel belongs to, also no disconnected one | removed, as today, except in the next row |
| `remove` of a live old-login app, not switched, a Unified app live | refused, as `retire` is: without an old-login app and without the switch nobody could connect |
| `remove` of an app Meta's callbacks named before | removed. A stored request still covers the channels of the app's other row. With none left it finds no channel and ends as done |
| `retire` of an app with an open incident | the incident closes in the same transaction: the app is off on purpose. A call still under way can't open it again: `flagApp` locks the app's row and does nothing for a retired one |
| `retire` of a retired app | changes nothing, writes no event and succeeds |
| `retire` of the last live app of a network | allowed. Connects then fail with `app_config` |
| `retire` of an app that both networks use | only the network named. The other keeps working |

**Channels of a retired app** keep their status, so they work again when the app comes back, as long as their token hasn't run out meanwhile. Nothing renews it in that time, so a channel whose token ran out needs a reconnect. `retire` says so. Until the app comes back:

- a post that comes due ends as `blocked/app_credentials_invalid`; no incident opens and the app isn't marked `misconfigured`, because the operator did this on purpose;
- a post whose send was recorded is still checked as [Moving a channel](#moving-a-channel) says once the channel has a usable token, and ends `unconfirmed` when the check window closes first;
- renewals and analytics skip them. The warning before a token runs out still comes. For these channels the sweep's query counts only expiries that haven't passed, so old tokens never take the places of tokens that can be renewed;
- the channel page shows them as "Reconnect", from a new field `appRetired` in the channel list.

## Connecting

### Which app a connect uses

| Situation | App | Who |
| --- | --- | --- |
| Switched | the live Unified app | anyone who may connect channels |
| Not switched, ordinary connect | the live old-login app | anyone who may connect channels |
| Not switched, **test connect** | the live Unified app | an instance admin who may connect channels in that workspace |
| Not switched, **reconnect** of a channel bound to the live Unified app | the live Unified app | anyone who may connect channels there |
| Not switched, reconnect of any other channel, also one bound to a retired Unified app | the live old-login app | anyone who may connect channels |

If the app named here is missing or broken, the connect fails with `app_config`. It never tries the other.

**The route** `POST …/channels/connect` takes two new optional fields, never both, and one that belongs to the first:

- `testLogin: true` asks for a test connect. 422 `not_supported` for another network, once switched, or without a live Unified app. 403 for a person who isn't an instance admin;
- `reconnect: <channel id>` names the channel being reconnected. The page sends it from every "Reconnect" button. 404 for a channel of another workspace or network. It decides the app only for Instagram; other networks ignore it.

`GET …/channels/providers` gains `testLogin` for each network: true only for an instance admin while a test connect is possible. For Instagram it also gains `switched`. The add-channel window then shows a second button, "Test the new login". With `testLogin`, `moves: [<channel id>, …]` names the channels the person agreed to move. 422 `not_supported` without `testLogin`, 404 for a channel of another workspace or network.

### What a connect saves

What was decided at the start is stored with the connect: the app, whether it is ordinary, a test or a reconnect, and the `moves`. The callback follows that, also when the switch happened in between. "After the switch" below means started after it.

| Event | Outcome |
| --- | --- |
| Ordinary connect after the switch | every account Meta returns is saved, or none, as in ADR-0053. A channel bound to an old-login app moves |
| Ordinary connect or reconnect through the old login; every other account | saved, as today |
| Ordinary connect or reconnect through the old login; the account is a channel bound to the live Unified app | nothing changes. The page shows `new_login_channel`: "This account already uses the new login", with a button that starts a reconnect of that channel. The redirect carries the channel's id for it. The button is the only way for a disconnected channel, which has no card |
| Through the old login; the account is a channel bound to a retired Unified app | the channel returns to the old login |
| Test connect; not switched, and the person is no longer an instance admin | `forbidden`, nothing saved |
| Test connect; every returned account that is a channel of this workspace on another app is named in `moves`, or there is none | all saved |
| Test connect; at least one such channel isn't named | nothing is saved and the token is dropped. The page shows `would_move_channels` with those channels: "This moves these channels to the new login". Its button starts a new test connect with their ids and the ids already named in `moves`. The page reads the server's current state for it: once `switched`, it starts an ordinary connect instead; not switched and `testLogin` false, there is no button and the page says that the test is no longer possible. To leave one out, the person unticks it at Meta |
| Reconnect after the switch | as an ordinary connect: every account Meta returns is saved, as ADR-0053 says, also a disconnected channel. The page names the channels it saved, as today |
| Reconnect through the Unified app, started before the switch | saves only returned accounts that are channels of this workspace already bound to that app, also when Meta returned more |
| The same; a returned account is a disconnected channel, and not the one named | not saved: a reconnect of one channel never revives another |
| The same; the channel named isn't among them | the others are saved and the page says that this account wasn't chosen at Meta |
| The same; none is left | `no_accounts` |
| The switch happened between start and callback, app of the old login | refused with `login_changed`: start again |
| The app was retired, removed or broken between start and callback | `app_config` |
| The switch happened between start and callback, Unified app | goes on by the rules of its start: a reconnect saves only what it could before, a test connect still asks before it moves a channel |
| The person cancels at Meta, or doesn't grant everything | `provider_denied` or `missing_permission`, as today |
| More than the allowed number of accounts | `too_many_accounts`, as today |

### The steps at Meta

1. **Start:** the dialog URL with `client_id`, `config_id`, `redirect_uri`, `response_type=code`, `override_default_response_type=true`, `state` and `prompt=login`. No `scope`.
2. **Exchange** the code for the token. `expires_in` gives the expiry; without it the token has none.
3. **Check** the token with `debug_token`: it is valid, belongs to this app, and holds `instagram_content_publish`; otherwise `missing_permission`. Other scopes only decide the channel's abilities, as today. A scope Kronaut doesn't know is ignored.
4. **Read** the app-scoped `id` from `/me`, stored as `provider_subject_id`. `client_business_id` isn't stored, because nothing uses it.
5. **List** the assigned accounts, following at most 10 `next` links and only to `graph.facebook.com`, as for Facebook Pages.

An account that is already a channel keeps its `account_kind`, unless a wipe set it to `unknown` ([ADR-0132](../adr/0132-a-meta-deletion-takes-the-copies-too.md)); that one and a new one get `business`, since this login doesn't say whether it is a creator account.

### Showing it to Meta's reviewers

A reviewer never becomes an instance admin on a live instance. The guide says:

- **An installation with no live old-login app** is switched from the start. A reviewer gets an ordinary account with its own workspace.
- **One that isn't switched:** the operator records the screencast with a test connect. If Meta also wants to log in, the operator starts a second, empty installation with the same Meta app, and adds its callback address to the configuration.

## The credential

- The old login's shape stays as it is.
- The new one is `{login: 'unified', userId, systemUserToken, issuedAt, scopes}`. The token has another name on purpose: the previous release requires `accessToken`, so it can't read the new shape and never sends the token to `graph.instagram.com`.
- Host, account path, signing, renewal and permission names all follow from the shape, in one place in `packages/providers/src/instagram/`. No other file asks which login it is. For the new login every read of the account uses the stored account id, also the follower count, because `/me` is the person there.
- Every call with a new token carries `appsecret_proof`, made from the app's current secret.

### Renewal

| Event | Outcome |
| --- | --- |
| Old-login token | as today |
| New token without expiry | never due |
| New token with an expiry, [check 5](#tests-on-a-real-app) passed | renewed in its last 7 days. The old token stays valid until its date, so an unknown answer is tried again |
| New token with an expiry, check 5 failed or not done | not renewed. The channel warns 7 days before, as networks without renewal do |
| Meta refuses a new token that isn't renewable, also in the middle of publishing | no renewal is tried. The channel goes to `needs_reauth` and the post to `blocked/account_needs_reauth`, or to `unconfirmed` after a recorded send |
| The app's secret is refused | `app_config`; the channel stays |

The manifest keeps `refresh: 'self_refresh'`. The runtime gains an optional `renewable(credentials)`; where it answers no, the sweep only warns, and sets the channel to `needs_reauth` once the token has run out, so it leaves the list the sweep reads. The publishing path treats `auth_expired` as `auth_revoked` instead of asking for a renewal. Analytics change nothing on the channel, as [ADR-0060](../adr/0060-provider-data-retention.md) says for networks without a retention rule: a channel that only gets read is noticed at its next post, at Meta's callback, or at the warning before a token runs out.

## Moving a channel

The working state of an Instagram send records its maker, login and client id, from the first child or container on. The published post keeps it in its `anchor`, which outlives the working state. Threads shares `_kit/meta-container.ts` but has one login, so for it every container has the same maker. A state written before this release has no maker, which counts as a move of an unknown kind.

"Same maker" below means same login and same client id as the token now in use. `PROVEN_MOVES` is a list in the code of the kinds of move, from login to login and same or other app, for which a test on a real app showed that the new token reads a container's true state. It is empty until slice 3.

| State of the part | Same maker | Other maker |
| --- | --- | --- |
| Nothing made | makes a container | makes a container |
| Children of a carousel, no container | goes on with them, as today | drops them and starts again. Nothing was public |
| Container, no send recorded | goes on with it, as today | drops it and its children and makes new ones. Nothing was public |
| Send recorded, container `PUBLISHED` | finds the post, as today | the same |
| Send recorded, container `FINISHED`, `EXPIRED` or `ERROR` | as today | kind proven: as today. Otherwise `unconfirmed` |
| Send recorded, container `IN_PROGRESS` | waits, as today | the same, and `unconfirmed` when the time is up |
| Send recorded, the container can't be read: refused, not found, no permission | as today | never `failed` and never sent again: `unconfirmed` |
| Send recorded, the network is down or limits the rate | tried again, as today | the same |
| The first comment waits, the post's `anchor` names its maker | posted, as today | same login, another app: posted, as today. From the old login to the new one: posted, if [check 7](#tests-on-a-real-app) passed. From the new login back to the old one: posted, if check 7 passed for that direction. Otherwise it ends before sending with `post_not_reachable`: "This post was made through another Instagram connection, so this one can't comment on it." |
| The first comment waits, the post has no `anchor` (made before this release) | the token is of the old login: posted, as today | the token is of the new login: as from the old login to the new one in the row above |

- **"As today" holds for a post in flight during the upgrade** too, except that its state has no maker. If its send was recorded and its container isn't `PUBLISHED`, it ends `unconfirmed` instead of being sent again. That also covers a post waiting after a rate limit on the send. It is at most a few posts, once.
- Both paths that look at a container follow this table: the check (`verifyContainer`) and the next attempt (`publishContainers`).
- **Analytics** read posts made through the other login with the token now in use. If check 7 fails for that direction, their numbers stop at the last reading.

## Errors

- **A refused proof** is `app_config`, for Facebook and Instagram. Meta documents no code for it, so check 6 records it.
- **Until check 6, Facebook stays as it is today,** also its code 100 (`invalid_parameter`): Kronaut can't tell a refused proof from a refused parameter, and a post Meta clearly rejects must keep its reason.
- **Until check 6, on the new login,** an error Kronaut doesn't know counts by the call that got it:

| Call | Outcome |
| --- | --- |
| Before the public send of a post. The quota call right before `media_publish` is one, so a wrong secret shows up here | `transient`: tried up to six times, within 15 minutes at most and often about 8. If the secret is repaired before the last try, the post goes out. Otherwise it ends `failed/attempts_exhausted`, or `failed` at its deadline, with nothing public, and a person can try again |
| The public send itself, and a first comment, which has no private call before it | `ambiguous`, as today: checked, then `unconfirmed` if the check can't settle it. Never sent again, also once the secret is repaired |
| Analytics | `transient`. As `permanent`, one wrong secret would end the readings of every post for good. A post that is really gone is then tried like one behind an outage |

No incident opens for it, so until check 6 the operator sees a wrong secret only in failed posts. That is a reason not to switch before slice 3 is done.

**Error codes** of `graph.facebook.com` for Instagram are the ones `graph-errors.ts` already knows. Slice 2 compares them with Meta's error page.

## Meta's callbacks

The addresses stay `/v1/meta/instagram/…` and `/v1/meta/facebook/…`.

| Event | Outcome |
| --- | --- |
| A request arrives at either address | its signature is compared with the current secret of every Facebook and Instagram server app, also retired ones. No match: 400, as today |
| It matches an app | stored with that app's client id, once per address, kind and request |
| The job runs | in each workspace it takes the channels bound to any row of that app, on both networks, that ADR-0057's rule for their network matches. No others |
| The channel was moved to another app since | not touched: its new grant wasn't removed |
| The same request comes to both addresses | the second finds nothing left to do |
| The secret was replaced a moment ago | the old one counts for at most 60 more seconds, the cache ADR-0057 allows |
| A row stored before this release | runs as today, by network |
| Several rows with one client id match | one app, whatever their sort, so a forgotten `--config-id` stops no Facebook callback |
| Rows with different client ids share a secret | not possible at Meta. If it happens, the request is refused, because it is unclear whose it is |

Threads keeps its own address, secret and matching.

## Permissions

The manifest declares both lists:

- `UNIFIED_SCOPES`: `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`, `instagram_manage_insights`. From slice 4 on this is `auth.scopes`, so the guide and the docs show it.
- `instagram_manage_messages` is in every configuration, because Meta doesn't let the operator remove it (check 1). Kronaut never uses it and doesn't declare it. The guide says so, and tells the operator to remove the two ads permissions and add `instagram_manage_insights`.
- The old login's list stays in `instagram/` and builds its request. Until slice 4 it is still `auth.scopes`.

**Who may do what:** no API key, MCP tool or agent can register, repair, retire or switch, and none can start a connect. Retiring and switching are written to `security_events`: `retire` writes its event in the transaction of the change, as ADR-0117 asks of every command, and the switch's comes from its function under [Data](#data).

## Data

One migration in slice 1 and one in slice 2. The coordinator gives the numbers.

| Where | Change |
| --- | --- |
| `provider_apps.login_config_id` | `text`, null, digits only, only on instance rows with an empty host. Guarded: the trigger `trg_provider_app_instance_guard` already refuses it to the app |
| Trigger on `provider_apps`, `trg_provider_app_sort_guard` | refuses a change of `login_config_id` from a value to null always, and from null to a value when any channel names the row, also a disconnected one. Its function is `SECURITY DEFINER`, because the operator can't read channels |
| `provider_apps.secret_version` | `integer`, starts at 1 and goes up with each new secret. The fence for `flagApp` |
| `sweep_expiring_credentials` | the existing function, replaced in slice 1: for a channel whose app is `disabled`, on every network, it selects and sorts by the soonest expiry that hasn't passed, and leaves the channel out when there is none. Tested also with a passed access expiry and a refresh expiry far ahead |
| `instance_state.unified_login_since` | `timestamptz`, null. The app and the broker read it. Only `switch_unified_login()` sets it, a `SECURITY DEFINER` function for the operator that writes the event and never clears it |
| `count_app_channels(app_id)` | a `SECURITY DEFINER` function for the operator: the number of channels that aren't disconnected, nothing else |
| `meta_lifecycle_requests.app_client_id` | `text`, null only for a row stored before this release. The client id and not the row's id, so a request outlives the removal of one of the app's rows |

`backup import` keeps the switch as the backup has it. A backup from before the switch brings back the time before it, so the guide says to run `switch-login` again after such a restore.

## Upgrading

Nothing changes for an operator who does nothing: the old-login app stays live and every connect uses it.

- **Two live old-login apps** can exist, because today's `register` only looks for an `active` one. Connects go on using the single active one, as today. A Unified app can be registered once one of the two is retired.
- **Going back to the previous release** after a Unified app was registered: with both apps active, the previous release finds two and refuses every Instagram connect. Channels on the new login fail to publish without sending anything, and need a reconnect. It also answers 400 to Meta's callbacks for Instagram, so a deletion request in that time is lost. The release notes say so, and tell the operator to retire the Unified app first while an old-login app is live: connects and the old login's callbacks then work in the previous release, and only callbacks of the Unified app are lost. Without a live old-login app, nobody can connect Instagram in the previous release.

## Tests on a real app

These need a Meta app that a business portfolio owns, a test account and a person in the browser. Check 1 is done. Checks 2 to 8 run in slice 3 on a test installation and their results go to `provider-facts.md` with the date.

| # | Question | If the answer is no |
| --- | --- | --- |
| 1 | Can a configuration be saved without `instagram_manage_messages`? | **No** (2026-12-29, the maintainer's app): it can't be removed. The maintainer decided to go on with it |
| 2 | Do both logins give the same account id? | the guide doesn't move and ADR-0120 is reopened |
| 3 | Do removal and deletion reach the right channel on each login, with both under one Meta app, and which secret signs them? | the guide doesn't move until deletion works another way |
| 4 | Does the new token read the true state of a container made through the old login: published, finished, expired? | `PROVEN_MOVES` stays empty for this kind |
| 5 | Is a token with 60 days renewed? | the guide says to choose a token that doesn't expire |
| 6 | Which error does a refused proof give? Does everything work with "Require App Secret" on, also the upload of a Facebook Reel? | the guide doesn't recommend the setting |
| 7 | Can posts from the old login be read and commented on through the new one, and the other way round? | the guide and the comment's error say so |
| 8 | Does the exchange need `redirect_uri`, and does `debug_token` show the scopes of this token? | slice 2's code is corrected |
| 9 | Can a customer without a role on the app connect while `instagram_manage_messages` has no Advanced Access? | the guide doesn't move, and the maintainer decides how to go on. Asking for that permission in App Review too may fail, because Kronaut doesn't use it |

An expired container takes 24 hours, so check 4 takes two days. Check 9 needs an app that passed App Review for the other permissions, so only slice 4 waits for it. An operator with both apps runs it before `switch-login`, and stays on the old login if customers can't connect.

## Slices

An interactive session builds each slice as its own PR into `main`. There are no TASK files: the work changes stored secrets, database rights and `docs/**`. After every slice `main` can be released.

**Slice 1: apps and callbacks.** `retire`, bringing an app back, `replace-secret` for a whole app, channels of a retired app, callbacks bound to the app. Useful without the new login. Done when:

1. Every row of the [command table](#every-outcome-of-a-command) that needs no Unified app behaves as written.
2. A post of a channel whose app is retired sends nothing, and goes out after the app came back and a person tried again.
3. Every row of the [callback table](#metas-callbacks) behaves as written, with a request signed by a retired app and one signed with a replaced secret.

**Slice 2: the new login.** The places that assume one app a network: `readyProviders` offers Instagram when the app an ordinary connect would use is active, `provider-app review` takes `--client-id`, and Settings → Networks shows both apps. Unified apps, `replace-config`, `switch-login`, connecting, publishing, checking, renewing, analytics, the test connect in the add-channel window, en, sk and cs texts. The guide doesn't mention it yet. Done when:

1. Every remaining row of the tables for commands, [connects](#what-a-connect-saves), [renewals](#renewal) and [moves](#moving-a-channel) behaves as written, each in its own test.
2. The provider conformance suite passes for both logins. A test shows that a new token never goes to `graph.instagram.com` and an old one never to `graph.facebook.com`.
3. The previous release's `parseCredentials` refuses the new shape: a test keeps a copy of that schema.
4. A switch or a retirement that commits between a connect's start and its save is seen by the save.
5. The PR shows screenshots of the add-channel window, the question before channels move and the channel card, before and after.

**Slice 3: the tests on a real app.** Results in `provider-facts.md`, `PROVEN_MOVES`, the renewal and the error code set from them. Done when checks 2 to 8 have an answer.

**Slice 4: the guide moves.** Setup guide, `docs/guides/self-hosting.md`, the docs page, Operations, the provider contract chapter, `auth.scopes`; a new old-login app is refused. Only if checks 2, 3 and 9 passed. From here on a new installation has no old login to stay on, so its customers must be able to connect. Done when:

1. A person follows the guide from an empty server to a published post.
2. The guide says what customers need: a professional account in a business portfolio.
3. The guide says what the operator needs before customers can connect: Business Verification of the portfolio, "Become a Tech Provider" in the app dashboard, and App Review for the four permissions Kronaut uses. None of it is needed to test with accounts that have a role on the app.
4. The disconnect dialog says where at Meta to remove Kronaut.
5. This PRD is deleted.

## Testing

- **Provider:** fixtures for both logins through the shared kit, plus one table test each for the renewal and move tables.
- **Database:** the command, connect and callback tables against a real Postgres, including two transactions at once for the lock, and that `backup import` keeps the switch.
- **Web:** the test button is shown to instance admins only, the question names the channels that would move, the card of a retired app.
- **End to end:** the smoke suite connects through a fake Meta, once per login.

## Decisions

| Decision | Why |
| --- | --- |
| The sort is a column. Only an app without channels changes it, and only to Unified | One question decides host, secret and matching. A changed sort would leave channels with the wrong one, and without channels it only repairs a typing mistake |
| The switch is stored in `instance_state` | It is a fact about the instance. On an app's row it would be lost when that app is retired |
| A test connect that would move a channel saves nothing, asks, and starts again | Kronaut learns only after Meta's dialog which accounts come back. The picker would hold their tokens while the person chooses, which [ADR-0062](../adr/0062-kronaut-picker-for-providers-without-one.md) forbids |
| Kronaut goes on although Meta forces the messages permission | The maintainer's decision of 2026-12-29. The old login stays until the operator switches, and the guide moves only once customers can connect, so a refusal by Meta stops nothing that works |
| A state without a maker counts as an unknown move | The other way round, a channel moved at the wrong moment could post twice |
| Channels of a retired app keep their status | The app can come back, and then only channels whose token ran out need a reconnect |

## Open questions

- Check 9: whether customers can connect while the messages permission has no Advanced Access.
