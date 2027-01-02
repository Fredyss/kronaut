# PRD-010: Credential broker

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

This builds [ADR-0095](../adr/0095-credential-broker.md) (#354): a small separate process, the **broker**, becomes the only running part of Kronaut that can open a stored secret. The app asks it to do things, such as "publish this destination", and gets results back, never a secret.

When it is done:

- the app can't read a stored secret;
- the app can't point one at another host, provider app or account;
- a send that may have reached a network is sent again only after a person confirmed that it may be there twice;
- what a person sees and does stays the same, apart from the [four changes](#what-people-notice) below.

Not needed for the first release. It is the base for signed publishing (#355).

## Scope

**In:**

- The broker process, its container, socket, database role and login.
- Moving every use of a sealed secret into it: connecting channels, publishing, checking, refreshing, analytics, short links, webhooks, Meta's callbacks and authenticator codes.
- The database grants that keep the app from changing what steers a secret.
- A send record that only the broker writes.
- Upgrading existing instances, and taking the key-encryption key (KEK) out of the app.
- Measuring idle memory.

**Out (non-goals):**

- Whether a person allowed a post, and what it says: [ADR-0096](../adr/0096-signed-publishing.md), #355. See [What waits for #355](#what-waits-for-355).
- The broker's public listener, its own mail login, break-glass requests and the `doctor` check on its host. They exist for ADR-0096 and come with it.
- What ADR-0095 leaves in the app: `KRONAUT_SECRET`, tokens stored as hashes, and the SMTP password.
- Exporting a workspace and erasing a person (#358). [Erasure](#erasure) says what that work can rely on.

## Before the build

| Must be on `main` first | Why |
| --- | --- |
| This PRD, [ADR-0108](../adr/0108-send-again-until-signed-publishing.md) and [ADR-0109](../adr/0109-the-brokers-global-tables.md) | ADR-0108 settles "Send again"; ADR-0109 the authenticator table and the role's global grants |
| The build of [ADR-0101](../adr/0101-standing-approval-for-a-sign-in-agent.md) | It changes the claim and the publishing code |
| Slice 1 of PRD-009 (on `main`; now in [Security](../architecture/06-security.md)) | It adds the first use of the authenticator secret |

- Slice 5 below also waits for PRD-009's slices 2 and 3, which set a factor up and clear it.
- The build doesn't wait for the live proof (#348). If the proof was finished before slice 4 lands, it is repeated afterwards, because slice 4 changes the code that publishes.
- **Work that may land meanwhile and moves too:** reading click counts from the shortener uses its key, so it becomes the action `links.clicks`, and the broker writes the counts (slice 4). Delayed parts ([ADR-0104](../adr/0104-replies-and-comments-can-wait.md)) keep their due time in the app, counted from the `settled_at` of the part before; waiting on purpose counts as no attempt. If they ship before slice 4, its migration copies the confirmation time into `settled_at`. A workspace export (#358) lists the new tables: send records without their working state, never `channel_connects` or `user_totp_seeds`. When a channel's data is wiped, a finished export ends and one being made starts over, so the broker, which wipes from slice 3 on, may set `outdated` and `expires_at` on `workspace_exports` and nothing else there. Any other new use of a sealed secret gets an action in the slice of its group.
- While a slice is open, nothing else works on `packages/providers`, `packages/credentials` or `apps/server/src/steps/publish/`.

## Terms

The [Glossary](../../GLOSSARY.md) gains these in slice 1:

- **Broker:** the separate piece of Kronaut that alone can use the stored secrets of workspaces and people. The rest of Kronaut asks it for a result and never gets a stored secret.
- **Part:** the main post of a destination, or one of its replies or comments. Parts go out in order, each on its own.
- **Send record:** what the broker knows about each part it sent: that it is live, that it may be live, or that it isn't.
- **Re-send:** sending a part again although it may already be live. Only a person can allow it, with "Send again" or by scheduling it anew, and each time allows one more send. Not a retry, which the same schedule makes by itself after a refusal or a check.

In this plan **broker action**, or action for short, is one named request from the app to the broker. It isn't the action of a route in `defineRoute`. What people read keeps the Glossary's words: Settings → System and `kronaut broker-review` say network app and server app, not provider app and instance app.

## How it works

```text
browser, agents ──> app ──socket──> broker ──> networks, shorteners, webhook endpoints
                     │                 │
                     └──── postgres ───┘
               (kronaut_app)    (kronaut_broker)
```

- **Process:** the same image, started with `--role=broker`. `--role=all` doesn't include it. One broker runs per instance.
- **Code:** two new tiers above `actors` in `apps/server/src`, because folders of one tier can't import each other. `broker/` is the top one and holds the actions: `channels`, `publish`, `analytics`, `links`, `webhooks`, `meta`, `authenticator` and `upkeep`. `broker-steps/` lies right below it and holds what several of them need: `network` (what a call to a network takes: database, providers, limits), `refresh`, `shorten` and `wipe`, which deletes a channel's credential and profile for `channel.drop_data` and `meta.apply`. `credential.refresh` and `app.*` belong to `broker/channels`. `start-broker.ts` in the `src` root puts the actions together and answers `ping`; `main.ts` loads it only for `--role=broker`, so the broker never loads the app's modules. Opening and sealing stay in `infrastructure/credentials`. After slice 6 only the two broker tiers and `actors/cli` import that folder, only it and `actors/cli` import `@kronaut/credentials`, and only `start-broker.ts` imports `broker/` (checked in `tools/lint`).
- **Interface:** the typed action list and the client live in the base folder `base/broker/`, and features import nothing else of the broker. A call names what is wanted by id and ends in one of four ways: the action's answer, `refused` with a reason, `not_started`, or `unknown`. Only `not_started` may be called again without a look at the tables below. The client has two adapters, the socket and the one in the same process for tests.
- **Socket:** `/run/kronaut-broker/broker.sock` on a volume that only `app` and `broker` mount. One connection carries one action: one line of JSON in, one line out, at most 1 MiB each, both checked against the action's Zod schema. It is no HTTP server, so no route can appear on it.
- **Unknown action or unknown field:** refused, nothing done.
- **Media:** the broker mounts `/data` read-only for uploads. Networks that fetch media by link get links the app signed and passed along, since the signing key comes from `KRONAUT_SECRET`, which the broker doesn't have. A link must have exactly the origin of `KRONAUT_MEDIA_URL`, and its path must name the storage key of that media item.
- **Uploads match the content:** the broker opens files only through the store in `packages/media`. Each read checks the size, loads the file into memory once, checks the SHA-256 from the frozen content on those bytes and hands exactly those bytes to the provider. No file is read again without the same check. One that differs ends the run as `snapshot_invalid`.
- **Never inside a transaction:** the app doesn't call the broker while it holds a database transaction, because the broker may need the same rows. The client throws when it is called inside `withTenant` or `withActor`.
- **Jobs stay in the app.** The broker has no queue and no cron. The app's sweeps find work and name it by id.
- **Audit and events:** when the broker changes a row, it writes the audit entry, notification and webhook event of that change in the same transaction, as the app does today. The app passes who asked.

### Actions

| Group | Actions | Answer |
| --- | --- | --- |
| Health | `ping` | version |
| Channels | `channel.connect_start`, `connect_finish`, `connect_candidates`, `connect_pick`, `connect_discard`, `connect_chat`, `disconnect`, `end`, `revoke`, `drop_data`, `live_options`, `capabilities` | a link to open, channel ids, candidates' names, or options |
| Credentials | `credential.refresh` | refreshed, rejected or try later; whether a warning was sent |
| Provider apps | `app.register`, `app.replace_secret`, `app.check_bot_token`, `app.save_bot_token`, `app.disable` | the app without secrets |
| Publishing | `publish.run`, `publish.check`, `publish.cover` | what happened; see [Publishing](#publishing) and, for a cover, [Covers of live videos](../architecture/05-publishing-pipeline.md#covers-of-live-videos) |
| Analytics | `analytics.post`, `analytics.account` | numbers and the public profile |
| Short links | `shortener.save`, `shortener.remove`, `links.ensure`, `links.clicks` | the settings without the key; how many links of a destination are still waiting; how many click counts were read |
| Webhooks | `webhook.create`, `webhook.change_url`, `webhook.rotate`, `webhook.remove`, `webhook.deliver` | the first three return the new signing secret once |
| Meta | `meta.verify`, `meta.apply`, `meta.empty_channel` | valid or not and the person's id at Meta; number of channels changed |
| Authenticator | `totp.start`, `totp.check` | `start` returns the new secret once; `check` returns the matching time step or none |
| Upkeep | `workspace.tidy` | counts |

- Every action except `ping`, `meta.verify` and `totp.*` names a workspace, and the broker works under `tenant_isolation` for it. `totp.*` names a person.
- **Deadlines:** every action has one, 30 seconds by default. An action that makes one call to a network (`live_options`, `capabilities`, `app.check_bot_token`) has 45, so a silent network isn't taken for a silent broker; so have `links.ensure` and `links.clicks`, which may ask for 30 seconds. `credential.refresh`, `revoke`, the connect actions and `analytics.*` have 90, since a refresh may wait a minute for another one and a statistics read may ask for each post on its own, `publish.cover` has 4 minutes, and `publish.run` has 30 minutes for the whole run. Client and broker both hold it. At the deadline the client closes the connection and answers "unknown". The 30 minutes are enough for the largest allowed video (300 MB) on an upload line of 2 Mbit/s.
- **Not a use of a secret:** the public OAuth documents (`/oauth/:provider/:name`, Bluesky's client metadata and keys). They need only `client_id` and `public_jwk`, so from slice 3 on the app builds them from those columns alone, also while the broker is down.
- **The network comes from the channel.** For every action the broker takes the provider, its code and its host list only from `social_accounts.provider`, and `provider_apps.provider` must be the same. A destination that names another provider is refused as `snapshot_invalid`. A foreign key on workspace, channel and provider holds it in the database too.
- **Nothing secret in an answer:** before the broker answers, logs or writes a column the app can read, it removes every secret it opened or received in that action, as plain text, URL-encoded, form-encoded and in base64. That covers authorization codes, PKCE verifiers and upload session links. An error text that held one becomes a fixed code. Secrets are removed before a text is cut. The only exceptions are the copy-once secrets in the table above and the `state` inside a connect link. Otherwise texts pass through as today, cut to the same lengths.

### What people notice

1. **A changed webhook URL gets a new signing secret.** `PATCH …/webhooks/:webhookId` answers 422 when `url` differs. A new route `POST …/webhooks/:webhookId/change-url` takes the URL and returns the secret once, like rotating, and like rotating it has no idempotency key. The old secret and a previous one end at once.
2. **A changed shortener address asks for the API key again.** Without `apiKey` in the same request, a changed `baseUrl` answers 422 at `body.apiKey`.
3. **When the broker is down,** Settings → System says so, and connecting a channel or saving a key answers 503 `unavailable`.
4. **Scheduling a part that may already be live asks a person first,** however it is scheduled. See [Send again](#send-again).

`workspace.tidy` runs daily for each workspace, called by the app's retention job. It empties a webhook's previous secret once its 24 hours are over, deletes `short_links` after 90 days, expired `channel_connects`, prepared re-sends whose `send_id` is no longer the open one, whose confirmation is withdrawn or whose post is deleted, and send records as [Erasure](#erasure) says.

## Guarded columns and tables

The rule comes from ADR-0095: what the broker reads to decide which secret is used, where it goes, or whether and where a `public` step sends is written only by the broker.

| Table | Only the broker writes | The app can't read | The app still writes |
| --- | --- | --- | --- |
| `account_credentials` | everything | the sealed columns | nothing |
| `social_accounts` | everything not listed at the right | nothing hidden | `brand_id`, `location_id`, `saved_text_id`, `shorten_links` |
| `provider_apps` | everything; instance apps by the operator | the sealed columns | nothing |
| `provider_app_keys` | nobody at runtime; the operator | the sealed columns | nothing |
| `link_shorteners` | everything | the sealed columns | nothing |
| `short_links` | everything | nothing hidden | nothing |
| `webhook_endpoints` | insert, delete, `url`, the secret columns, `previous_secret_expires_at` | the sealed columns | `description`, `events`, `enabled`, `disabled_reason`, `paused_at` (a person confirms the webhook after a restore), `updated_at`, failure counters (the broker resets these with the URL) |
| `destination_sends` (new) | everything | `provider_state` | nothing |
| `destination_resends` (new) | everything | everything | nothing |
| `destination_covers` (new, ADR-0129) | the tries, the times, the doubt, a cover that waits, and any change to one that has ended, besides `told_at` | nothing hidden | `state` and `reason` to end one that waits, `ends_as` during a try, `told_at`; a new row only for a cover that has ended, of a video that was never found |
| `channel_connects` (new) | everything | everything | nothing |
| `user_totp_seeds` (new) | adding; two owner functions delete | everything | nothing; see [Authenticator codes](#authenticator-codes) |

- **"Is a secret set?"** `provider_apps` gains `has_client_secret` and `has_bot_token`, generated by the database from the sealed columns, so the flag can't differ from the value. PostgreSQL fills such columns only after the `BEFORE` triggers, so slice 3's migration leaves both out of the comparison in `trg_provider_app_instance_guard`; otherwise no instance app that has a secret could change its status. In the other tables a row means a secret is set.
- **`updated_at`** is written by the existing triggers and is no steering column.
- **Not trusted instead of guarded:** `post_destinations.provider_state`, `remote_id`, `destination_items.*` and the results in `publish_attempts` stay the app's working copies. The broker decides nothing from them; it reads its send record. A destination without a record has never been sent: the [upgrade](#publishing-during-the-upgrade) writes one for everything older.
- **Inputs, not guarded:** the ids in an action. The app may name any channel, destination or webhook of the workspace. It can't change what that id leads to.

### Every outcome of a change to a guarded value

| Event | Outcome |
| --- | --- |
| The app writes a guarded column or table | the database refuses it |
| A person changes the URL of a webhook | new secret, returned once; the old one is gone. The failure counters start at zero in the same transaction, as today |
| A person changes the shortener's address | refused without a new key; with one, the old key is replaced in the same transaction. Its provider can't change, as today: remove it and connect the other |
| A person changes only the shortener's short domain | the key stays: same host, same account |
| A person changes to another client id for a network | as today: the old provider app is disabled and the new one is registered with its own secret. A client id never changes within a row |
| A person disables a workspace's provider app | its secret is used for nothing more, except to end the tokens of channels that are disconnected later; registering the same client id again needs the secret again, as today |
| A new bot token belongs to another bot | refused, as today |
| A channel is connected again with the same account | new credential in the same row; the old one is replaced in the same transaction |
| A channel is connected with another account | it is another channel; the first keeps its own credential |
| A channel is reconnected through another provider app | the credential and `provider_app_id` change together |
| A secret is removed | the broker deletes the row or empties the sealed columns, the flag turns false, and the next use answers "not set" |
| Two changes at once | one after the other through the row lock; the later one is judged against the new row |
| The broker dies before the commit | nothing changed; the person tries again |
| The answer gets lost after the commit | the change stands. A copy-once secret nobody saw is replaced by rotating |

## Outside `tenant_isolation`

`kronaut_broker` is bound by row-level security and never `BYPASSRLS`. It owns nothing and runs no `SECURITY DEFINER` function. Its access to global tables is the list in ADR-0109:

| Table | How the broker reaches it |
| --- | --- |
| `provider_apps`, `provider_app_keys` | a policy for its role: instance rows and rows of the current workspace. The guard trigger covers this role too, so on an operator's app it changes only `status` and `last_verified_at` |
| `provider_app_incidents` | direct grants, to open and resolve incidents |
| `instance_state` | `SELECT`, to see a pause |
| `user_totp_seeds` | a `self_only` policy: only rows of the person set as the actor |

Everything else that crosses workspaces stays with the app:

| Need | Who does it |
| --- | --- |
| Finding expiring credentials, due posts, due webhooks | the app's existing sweeps; they return ids, and the broker re-reads the row in its workspace |
| A Meta deletion that matches several workspaces | the app walks the workspaces and calls `meta.apply` for each |
| Rate buckets, also the ten app registrations an hour | the app takes the token before it calls. For a registration it looks first for an active app with this host and redirect URI, and takes a token only when there is none. If the broker then has to register after all, it answers `registration_needed` unless the app said it holds a token, and the app takes one and calls again |
| An OAuth callback that arrives without a workspace | the app keeps `sha256(state)` → workspace in `ephemeral_kv`. It only routes; see [Connecting a channel](#connecting-a-channel) |
| Heartbeats | the app calls `ping` and shows the result |

| Event | Outcome |
| --- | --- |
| An action names a row of another workspace | not found |
| An action has no workspace or person set | no rows visible, so not found |
| A named person doesn't exist | no seed, so no code matches |
| An app of another workspace is named for a connect | not found |

In tenant tables the role gets `SELECT` where an action reads, and writes only where this PRD says it writes. To lock a post and its destination it needs an `UPDATE` right on one column of each, so it gets `updated_at` and nothing else. Each slice adds the exact list to `packages/db/test/privileges.sql`.

## Publishing

### Who does what

| App (worker) | Broker |
| --- | --- |
| Finds due destinations, checks approval, policy and schedule, claims, holds the lease | Reads the frozen content and re-computes its hash |
| Asks for `publish.run` and `publish.check` | Makes short links, fixes each part's final text, opens the credential, calls the network |
| Decides retry, backoff and give-up from the answer, and moves the destination's state | Writes the send record before each `public` step and after its result |
| Shows results | Refreshes an expired token, flags a channel or provider app that was refused |

One attempt:

1. The worker calls `ping`. Without an answer it claims nothing and tries again in a minute; no attempt is counted.
2. It claims as today and calls `publish.run` with the destination, the attempt and the signed media links.
3. The broker makes a random `run_id` for the call, and refuses it when a run for this destination is alive. It loads channel, app and frozen content. A hash that doesn't match the destination's ends the run as `snapshot_invalid`, as today.
4. On the first run it makes the short links that are still missing, for at most 10 seconds, falling back to the long link as today. Then it stores each part's final text, settings and media list in the send record. Later runs of the same content use them. The claim no longer writes `destination_items.rendered_text`; whatever shows the sent text reads the record.
5. It runs the provider's steps. Before each `public` step it takes the [write-ahead transaction](#the-write-ahead-transaction).
6. It records the result, then answers. The answer adds only what the record can't hold: `refused` with its reason, `running` among them, or an error from before the first `public` step. One function in `steps/publish` turns the record, the answer, the current attempt's id and the destination's `resend_send_id` into its next state. The worker and the reaper both use it, the reaper without an answer, so a lost answer takes no path of its own.

What that function says when there is no answer, first match first:

| Record | Next state |
| --- | --- |
| `confirmed` or `open`, for another channel, provider or type; or `confirmed` with other content | `snapshot_invalid` |
| `confirmed` | published, or on to the next part |
| `open`, and its `send_id` is the confirmed one in `resend_send_id` | `retry_wait`: the re-send hasn't started; `unconfirmed` when a cancel was asked for |
| `open`, with an `unproven` refusal, for the same schedule | as the answer or the refusal says, but `verifying` where it would fail or a cancel was asked for, and `unconfirmed` where it would be blocked |
| `open`, with another `refusal` | `unconfirmed` |
| `open` | `verifying` |
| `ready`, `refused` by this attempt | failed or `retry_wait`, as the refusal says |
| `ready` otherwise, also with a refusal from an earlier attempt | `retry_wait` |

The worker renews the lease while it waits, at most until the action's deadline. When it loses the lease or stops, it closes the connection: before a `public` step the broker ends the run there; after one it finishes and records the result.

### The send record

`destination_sends` is a tenant table with one row for each part of a destination, the main post and every thread item or comment:

`workspace_id, destination_id, position` (key), `social_account_id`, `provider`, `publish_type`, `settings`, `media` (ids and SHA-256), `content_hash`, `frozen_at`, `rendered_text`, `rendered_sha256`, `provider_state`, `state`, `basis`, `refusal`, `resent`, `run_id`, `send_id`, `attempt_id`, `opened_at`, `settled_at`, `remote_id`, `remote_url`, `anchor`.

| State | Meaning | May a `public` step start? |
| --- | --- | --- |
| `ready` | nothing was sent, or the last send is known not to have arrived | yes |
| `open` | a send started and its result isn't known | no, except the run that opened it, the next try of the same schedule after an `unproven` refusal, and one confirmed "Send again" |
| `confirmed` | it is live | never |

- `basis` says why a row is `ready`: `new`, `refused` or `absent`. `refusal` keeps the error's kind, code, message and retry time, so a retry can be planned from the record alone.
- **One run at a time writes:** a run puts its `run_id` on a `ready` row when it starts, and on an `open` one only when it re-sends that part or goes on after an `unproven` refusal. Each later write of that run, working state included, needs the same `run_id`, and after a send the same `send_id`. The app picks the attempt id, so that never serves as proof. Only one run per destination is alive at a time.
- **A re-send waits outside the record.** Until its write-ahead commits, the broker keeps its new text, hash, settings, media and working state apart from those of the open send, in `destination_resends`, bound to the confirmed `send_id` and the new content hash. The write-ahead swaps them in together with the new `send_id`. A run that stops before it because the network is still processing leaves them, and the next run with the same `send_id` and hash takes them over. When either differs, or the re-send is withdrawn or given up, they are dropped. So a check still asks about the send that happened.
- **A re-sent part never becomes `ready` again.** The write-ahead of a re-send sets `resent` for good, because the send before it may be live whatever happens to this one. When the re-send is refused or found absent, the record stays `open` with a new `send_id`, and `refusal` says why. Another send needs a person's new confirmation.
- **A refusal can be `unproven`.** Some answers on the refusal lists count only because the next try asks the network first (the upload limits of YouTube, a temporary error of Instagram), or don't say whether a post was made (a video LinkedIn still waits for). Such a part stays `open`, with `unproven` in its `refusal`. The next try of the same schedule goes on with its working state. A new schedule has none, so a person is asked. A later refusal that proves itself says nothing about the send before it, so the part stays `open` then too. Only a check, a confirmed send or a person ends the doubt.
- **It has no foreign key to the destination,** only to the workspace. Deleting a post and making it again under the same id doesn't make its record forget.
- **It belongs to one channel.** When the destination names another channel, provider or type than the record, an `open` or `confirmed` record, or a `ready` one with the basis `absent`, refuses every send and every check, and stays as it is. A `ready` one with `new` or `refused` takes over the new channel, with new text and empty working state, in one write.
- **Only the broker's own evidence makes an `open` row `ready` again:** a clear refusal (`permanent`, or `transient` and `rate_limited` for an answer on the call's refusal list that isn't `unproven`), or a check that found the post absent under the manifest's `verify` rules. The app's `Witnessed` types stay, and the broker's answer becomes one of their sources. A record with `resent` or an `unproven` refusal is an exception, as above.
- **The network's working state** (upload sessions, container ids, record keys) moves here from `post_destinations.provider_state`. It is cleared when a part is confirmed, when the content changes, and, on a `ready` row, when the destination is scheduled anew. A re-send starts with an empty one, also with the same content, so it never depends on the first send's upload session.
- **A chain** sends a part only when the record of the part before it is `confirmed`, and replies to the id in that record. The part before is the nearest earlier one that isn't skipped: the broker works out from the frozen content and the manifest which parts the network can't take, as the claim does today (ADR-0055). A skipped part gets no record, is never sent and doesn't hold up the next one.

### The write-ahead transaction

It replaces the one of ADR-0008 and keeps its checks. In one transaction the broker locks the post, the destination and the record, in that order, and goes on only when all of this holds:

- the destination is `publishing`, this attempt holds it, the lease is live and nobody asked to cancel;
- the instance isn't paused, and the workspace isn't closed (ADR-0107), which counts as a cancel;
- the channel is `active`, belongs to this destination and is the one in the record, and its provider app is `active`;
- the record is `ready`, or `open` after an `unproven` refusal of the same schedule, or this same run opened its present `send_id`, or a re-send is allowed (below).

Then it sets the record to `open` with a new `send_id` and this `attempt_id`, empties `refusal`, and as before writes `publish_attempts.public_send_at` and the item's `sending`. The step starts after the commit.

### Send again

**A part may be live when its send record is `open`.** The app reads that from the record, no longer from the state of the item.

- Every way to schedule a destination with such a part needs `acknowledgeDuplicate`, or answers 422 `duplicate_risk`.
- **Only a person in a session can confirm.** An API key or connected agent that sends the field gets 403, the same way as with consent (ADR-0087), and MCP tools don't offer it. Series, evergreen pools and feeds never set it. The destination waits for a person.
- **A key can't take such a destination back either:** cancel or unschedule it, remove it from its post, delete the post, or end the cover another key's standing approval gives it. One with a part that is confirmed live keeps today's rules.
- With a person's confirmation, the app stores the record's `send_id` in a new column, `post_destinations.resend_send_id`, in the transaction that schedules. The broker reads it from the destination when a run starts and again, under the lock, in the write-ahead transaction, so a confirmation withdrawn before that counts for nothing.
- The broker opens the record again only if it is `open` with exactly that `send_id` and no run for it is alive. The new send has a new id, so one confirmation allows one more send.
- Unscheduling, cancelling, returning to draft and an edit empty `resend_send_id`. So do a backup import, `instance_mark_restored()` and the move to `restore_quarantine`, since the re-send may have gone out after the backup was made. Moving the time of a destination that is still scheduled keeps it when the content hash stays the same. Scheduling one that has ended asks again.

ADR-0108 decides this, and #355 replaces it with a sign-off.

### Every outcome of a send

| Event | Send record | Answer and what the app does |
| --- | --- | --- |
| Nothing `public` started, the run fails | stays `ready` | as today for each error kind |
| Write-ahead refused: cancelled, lease lost, paused or not this attempt's | unchanged | `refused` with the reason; as today, but `verifying` for one that was cancelled after an `unproven` refusal. Paused: `retry_wait`, sent only after the release |
| The channel or provider app isn't active | unchanged | `refused`; the destination becomes `blocked` |
| The record is `open`, without an `unproven` refusal of this schedule | unchanged, nothing sent | `unknown`; the destination goes to `verifying`, never to a retry |
| The record is `confirmed` with this content | unchanged, nothing sent | the recorded id and link; the part is published |
| The record is `confirmed` with other content | unchanged, nothing sent | `snapshot_invalid`. An edit of a live destination is refused earlier, as today |
| The network accepts | `confirmed` with id and link | published, or on to the next part |
| It names an existing post as the duplicate | `confirmed` with that id | published |
| It reports a duplicate without an id | stays `open` | `verifying` |
| It clearly refuses, as defined above, and the part was never re-sent | `ready`, `refused` | retry or failed, as today |
| Its refusal is `unproven`, or an earlier one of the same schedule was | stays `open` with the `refusal`, working state kept | retry; `verifying` when no try is left or it refuses for good |
| The next try after that ends before its `public` step: still processing for too long, a file that is gone, a crash in the last try | stays `open` | `verifying`, never `failed` |
| The same, because of the token or the app | stays `open` | `unconfirmed`, never `blocked` |
| The claim or a person stops the post while it waits for that try | stays `open` | `blocked`, `failed`, `canceled` or draft, as today; scheduling it anew asks a person |
| It refuses for the token or the app after the `public` step | stays `open` and keeps the `refusal`; the channel or app is flagged | `unconfirmed`, as today |
| Timeout, cut connection, unreadable answer, a server error off the list | stays `open` | `verifying` |
| It is still processing, before a `public` step | stays `ready`, working state kept | `retry_wait/provider_processing`, not counted, with the give-up time as today |
| It is still processing, after one | stays `open` | `verifying`, checked again later |
| The token is over, or ends within a minute, before the run sends anything | unchanged; the broker refreshes first | none: the same run goes on. Without a new token `retry_wait`, or `blocked` when the network refuses the renewal or the app |
| The network refuses the token before a `public` step | unchanged; the broker refreshes, unless this token was just renewed | `retry_wait`, immediately; `blocked` when it was just renewed |
| The worker dies or loses the socket before a `public` step | `ready` | the reaper sees no send and retries |
| The worker dies or loses the socket after one | the broker finishes and records the result | the reaper reads the record: `confirmed` publishes, `open` verifies, and `ready` follows its refusal: a permanent one fails, the others retry at their time |
| The run reaches its deadline | before a `public` step `ready`, after one `open` | the worker closes the connection, stops renewing the lease and reads the record |
| The broker accepts the call and never answers | whatever it wrote | the same, by the worker's own clock |
| The broker is told to stop | it takes no new action ("not started"), ends each run before its next `public` step, and finishes and records a send that has started | `retry_wait` or the result. A send still unfinished when the grace period ends stays `open` |
| The next attempt starts while an earlier run is alive | the earlier run's; the new call writes nothing | `running`: `retry_wait` for a minute, not counted. The earlier run has lost its connection, so it ends at its next step or records its send |
| The broker dies before the write-ahead commit | `ready` | `retry_wait`, safe |
| The broker dies after it | stays `open` | `verifying` |
| Writing the result fails after several tries | stays `open` | `unknown`, so `verifying`. The broker logs the network's id for the post |
| `publish.run` twice, one after the other or at once, also with the same attempt id | the first one's | the second gets `running` while the first is alive, and finds `open`, `ready` or `confirmed` afterwards |
| The destination was deleted and made again on another channel | unchanged, unless `ready` with `new` or `refused` | `snapshot_invalid`; nothing is sent |
| The destination names another provider than its channel | unchanged | `snapshot_invalid`; no secret is opened |
| A key or agent tries to confirm the re-send | unchanged | 403 |
| The content changed since the last send, record `ready` | new text and empty working state | sends the new content |
| The content changed, record `open` | unchanged | `unknown`, unless the destination holds the confirmed `send_id`; then it sends the new content |
| A re-send with the right `send_id` | `open` with a new `send_id`, from an empty working state | sends once |
| The network can't take a part of the chain | that part has no record | the part is `skipped`, and the next one follows the last part sent |
| A re-send with an old or foreign `send_id` | unchanged | `unknown` |
| A re-send is refused after its write-ahead, or a check finds it absent | `open` with a new `send_id`, never `ready` | `unconfirmed`, with the refusal shown; never retried by itself |
| A re-send is still processing before its `public` step | stays `open` with the old `send_id`; the prepared content is kept | `retry_wait/provider_processing` with the same confirmation, not `verifying` |
| A re-send fails, or its worker dies, before its `public` step | stays `open` with the old `send_id` | retried with the same confirmation, also by the reaper; scheduling it by hand asks again |
| A person marks it published by hand | stays `open` | published by hand; nothing is ever sent for it |
| The post is deleted during a send | the result is recorded | nothing left to update |
| A restored backup | as the backup held it | every `resend_send_id` is emptied, the instance is paused and past-due destinations are quarantined ([ADR-0020](../adr/0020-restore-quarantine-and-instance-fencing.md)). `open` rows are checked, never sent |

### Every outcome of a check

`publish.check` never starts a `public` step. It uses only the channel, provider, type, text, settings, media and working state in the record, not the destination's present content. It notes the `send_id` it asks about, and writes only if the record is still `open` with that `send_id` and no run for the destination is alive.

| Event | Send record | What the app does |
| --- | --- | --- |
| Found, and the destination still has the content that was sent | `confirmed` | published |
| Found, but the destination has other content by now | stays `open` | `unconfirmed`, never published: the older version is live, and sending the new one needs the confirmation |
| Absent, where the manifest's rules allow that conclusion, and the part was never re-sent | `ready`, `absent`; an `unproven` refusal stays, without that mark | retry; after a refusal, what it says |
| The same, but the part was re-sent | `open` with a new `send_id` | `unconfirmed` |
| The destination names another channel, provider or type than the record | unchanged, nothing is asked | `unconfirmed` |
| A re-send started or finished while the check was asking | unchanged by the check | its result is dropped; asked again later |
| The record's text or working state is missing | stays `open` | counts as not clear, never as absent |
| Not clear, or the check itself failed | stays `open` | asks again until the window ends, then `unconfirmed` |
| The run that sent it is still alive in the broker | stays `open` | asks again later, also for a network that can't be asked |
| No credential, or the channel or its app isn't active | stays `open` | as today, `unconfirmed` once the window ends |
| The record is `ready` or `confirmed` already | unchanged | the recorded result |

### Publishing during the upgrade

The upgrade stops the app first ([Rollout](#rollout)). In one transaction, slice 4's migration locks `post_destinations`, `destination_items` and `publish_attempts`, writes the records, and takes away the app's right to write `publish_attempts.public_send_at`. A worker of the old version that is still running then fails before its next send. From then on a missing record means `new`, and nothing reads the old columns to judge a send.

The first matching line counts for each part. An attempt without an `item_position` belongs to the main post. Only attempts of the kind `publish` count, because each check is an attempt too:

| Found at the migration | Record |
| --- | --- |
| The part is `confirmed`, or it is the main post of a published destination with a remote id | `confirmed` with its id, link and anchor |
| The part is `sending` or `unconfirmed`, or it is the current part of a destination that is `verifying` or `unconfirmed`. Not the current part in `sending` while its destination is in `retry_wait`: the old version leaves it so after a refusal, and the lines below decide | `open` |
| Before the newest attempt with a `public_send_at` there is another one that didn't end `permanent`, `rate_limited` or `retry_not_sent` | `open`, `resent` |
| The destination waits in `retry_wait` because a check found the post absent | `ready`, `absent` |
| The newest attempt with a `public_send_at` ended `permanent`, `rate_limited` or `retry_not_sent`, and any of them `rate_limited` on YouTube or `retry_not_sent` on Instagram or LinkedIn | `open`, with an `unproven` refusal |
| The newest attempt with a `public_send_at` ended `permanent`, `rate_limited` or `retry_not_sent` | `ready`, `refused` |
| Any other attempt with a `public_send_at` | `open` |
| The part is `skipped` | none |
| No attempt with a `public_send_at` | `ready`, `new` |

- The working state goes to the current part's record if that is `open`, `refused` or `absent`. After some refusals the next try first asks the network about the earlier upload, and for that it needs the state; scheduling anew empties it as always. A `new` part starts fresh. The final text and its hash are copied from `destination_items`, so nothing is rendered a second time. For an `open` part that happens only when the destination's `frozen_post_version` equals the attempt's `post_version`; otherwise the text stays empty.
- Every `open` record gets a new `send_id`, so a person can confirm a re-send. Its hash, settings and media come from the revision named by the attempt's `post_version`, not from the destination's present content. What can't be found stays empty, and a check then counts as not clear. If the part has more than one attempt that may have been sent, `resent` is set.
- A destination that was sent again and not yet published when the app stopped comes out as `open` without a confirmation. It is checked, never sent, and the person is asked once more.
- An attempt's `verify_absent` proves nothing by itself, because some networks' checks can't rule a post out.

## Connecting a channel

`channel_connects` holds what a connect needs between its steps: the workspace, `sha256` of the state or picker id, the person, the session's hash, provider, app, an expiry and the sealed content. It replaces the entries sealed with `oauth-pending/v1`. It is a tenant table that only the broker reads.

1. **Start:** the app checks the person's right and calls `connect_start`. The broker picks the app, registers with a Mastodon server when needed, stores the row and returns the link. The app stores the routing entry for the callback.
2. **Callback:** the app checks the session and the right again, finds the workspace by the state and calls `connect_finish`. The broker takes the row out, so it works once, and compares provider, person, session and, for a network with an app per server, the server ([ADR-0114](../adr/0114-each-server-gets-its-own-callback-address.md)).
3. **The offer:** the accounts are kept sealed in a new row for 15 minutes. The app reads the session and the right once more, because the network call can take a minute. **Nothing to choose:** the app calls `connect_pick` for all of them, and they are saved in one transaction with audit, incidents and events. A chat connects the same way. **Several to choose from:** the app puts the picker's id into the redirect. The page then asks `connect_candidates` for each account's id, name and handle, as today; `connect_pick` takes the choice and `connect_discard` cancels.

| Event | Outcome |
| --- | --- |
| State unknown, used or older than 10 minutes | `state_invalid`, as today |
| The routing entry names another workspace | the broker finds no row there: `state_invalid` |
| Another person, session, provider or server | `session_mismatch` or `state_invalid`; the row is used up. Someone without the right to connect in that workspace gets `forbidden`; the link is dead for them and everyone else |
| The network refuses | as today; an app that was refused is flagged |
| The broker dies after the exchange, before saving | the code is spent; the person connects again |
| The answer is lost between the offer and the pick, or the right is gone by then | nothing is connected; the person connects again |
| The answer is lost after saving | the channel is connected and the list shows it |
| The picker page is loaded again | the same list until it expires |
| The picker is expired, used, discarded or another person's | not found, as today |
| The picked account wasn't offered | refused, the row stays until it expires |
| The same callback twice at once | one connects, the other gets `state_invalid` |

**What this can't stop:** while the app is compromised, it decides who is told to open which link, so a channel connected in that time may end up in another workspace. The guide says to reconnect or revoke such channels. #355 decides whether a connect gets bound to a signed statement or to a page the broker serves.

**Disconnecting:** the app queues the revoke job first, to run a minute later, then calls `disconnect`. Once the broker confirms, the app makes that job due at once; the minute is only for a lost answer. `revoke` names the channel, not a version of its credential: it uses whatever credential the channel holds when it runs. It does nothing for a channel that isn't disconnected, and keeps today's rule for a grant that other channels share. If the call fails, the job finds an active channel and ends. After a lost answer, a person who connects again within that minute can, in the worst case, keep the old token alive at the network (the same channel) or have the new grant ended with the old one (another channel of the same grant), and then connects once more.

## Refreshing tokens

ADR-0009 stays: one lease per credential, one refresh, the new token saved before use. All of it runs in the broker, also for the expiry sweep, which calls `credential.refresh` with an id.

| Event | Outcome |
| --- | --- |
| Two refreshes at once | the lease lets one through, the other waits for its result, as today |
| The network rejects the refresh token | the channel needs a reconnect: status, incident, event and notification in one transaction |
| The network fails for the moment | nothing changes, a later run tries again |
| The app is misconfigured | the app is flagged, not the channel |
| The broker dies between the network's answer and the save | the next refresh finds the lease run out; a rejection then counts as a lost token, as today |
| A refresh saves after the revoke job was queued and before the channel is disconnected | the job revokes the new token, since that is the one the channel holds |
| The channel was disconnected meanwhile | the new token isn't saved and is revoked where the network allows it |

## Short links, webhooks and Meta

- **Short links:** the job that starts when a destination is frozen stays, so approvers see the short links before publishing ([ADR-0058](../adr/0058-short-links-swapped-in-at-the-first-claim.md)). It calls `links.ensure`, which reads the frozen content, calls the shortener and writes `short_links`, and it retries while links are waiting, as today. `publish.run` uses the same code for what is still missing.
- **Webhook delivery:** the app claims a delivery as today and calls `webhook.deliver` with its id. The broker reads payload, URL and secret, signs, sends and returns the status or an error code. The app finishes the row. A lost answer means another try, so an endpoint can get an event twice with the same id, as today.
- **Meta:** the app passes the signed request as it came. The broker checks it with the app's secret and returns the person's id. The app stores the request and calls `meta.apply` for each workspace. Applying it twice changes nothing the second time, and returns the same number: it counts the channels whose audit entry carries this request's id, also from an earlier call. The app stores the sum of the numbers instead of adding to it, so after a lost answer the status page still says what was deleted. `meta.empty_channel` empties one named channel in the same way, for an operator whose restore brought it back.

## Authenticator codes

`user_totp_seeds` holds `id`, `user_id`, the sealed secret and `created_at`. `users.totp_seed_id` says which one is in use. The sealed columns on `users` are emptied, the app loses its rights on them, and a later release drops them. Without that an older server, still running or started again, would take everyone with an authenticator app for a person without one and let the password alone in. The seal's bound ids don't change, so existing secrets are copied without opening them.

- **`totp.start`** makes a secret, stores it and returns it once with its id. PRD-009's setup token then carries that id instead of the secret.
- **`totp.check`** takes a person, a seed id and a code, and returns the matching time step or none. It writes nothing. The app calls it before its transaction, then locks the person's row and checks there that the seed is still the one in use and the step is later than `totp_last_step`. Counters, waits and sessions stay as PRD-009 has them.
- **Unused seeds:** a replaced, removed or never confirmed seed can't open a session, because only the one named in `users.totp_seed_id` counts. `purge_instance_retention`, which the app's daily job already runs, deletes seeds older than a day that no person uses. A setup lives 10 minutes, so none is still in progress. An action to delete them sooner would add calls that can get lost and still need this purge.

| Event | Outcome |
| --- | --- |
| Setup confirmed | the app sets `totp_seed_id` in PRD-009's transaction; a replaced seed is unused from then on |
| Setup never confirmed | the seed is never in use; the daily purge deletes it |
| The factor changed between the check and the lock | the code counts for nothing; at sign-in the person starts again, in an open session they get 409 `conflict` and try again |
| Factor removed | the id is emptied in the app's transaction; the daily purge deletes the seed |
| `second_factor_clear` | empties the id and deletes the seeds in one transaction |
| The broker is down | 503 `unavailable`, whatever the password beside the code, so it says nothing about the password; no counter changes, and no session opens without the code |

## When the broker is down

| Event | Outcome |
| --- | --- |
| Due posts | not claimed; tried again each minute, with no attempt counted. Past the late limit they fail as `late_window_exceeded`, as after any outage |
| A post being checked | checked later; the window of the network's rule still applies |
| Webhooks, refreshes, analytics, Meta callbacks | their jobs run again as after any failed call. Meta gets 503 |
| Connecting, saving a key, rotating a secret | 503 `unavailable`, nothing changed |
| Sign-in with an authenticator code | 503. A recovery code still works, since it isn't sealed |
| Everything else: writing, planning, approving, reading | works |
| The connection breaks before the request was written | the client answers "not started" |
| It breaks afterwards | the client answers "unknown". For a post the app reads the send record; for the rest the tables above say what happens |

`/readyz` doesn't depend on the broker: a red probe would take the whole app out of rotation. The container has its own health check with `ping`, but Compose only marks a failing container and doesn't restart it. So a watchdog thread in the broker sends `ping` every 15 seconds, over a second socket in the broker's own `/tmp` that the app can't reach and so can't fill, and ends the process after four misses in a row; `restart: unless-stopped` then starts it again. A send that was running stays `open` and is checked.

## Erasure

| Event | What goes, and who does it |
| --- | --- |
| A channel is disconnected | the network's grant is revoked at once; the credential is deleted after 30 days, as today, by `channel.drop_data` |
| A network's own retention rule | credential and profile through `channel.drop_data`, at that rule's time. The app then deletes the numbers and the channel's name on its posts |
| Meta asks for deletion | credential, profile, the provider's subject id, the channel's name on its posts, its numbers and the links to its posts, at once through `meta.apply` ([ADR-0132](../adr/0132-a-meta-deletion-takes-the-copies-too.md)). `channel.drop_data` removes what a post on its way brings later |
| A connect or picker isn't finished | the row is useless after 10 or 15 minutes and deleted by `workspace.tidy` |
| A shortener, webhook or provider app is removed | its secret goes with the row |
| A post is deleted | drafts, versions and destinations as today. Its send record stays 180 days after the last send, then `workspace.tidy` removes it, or in its next run when no send ever started; while the destination exists, the record does too. The next run empties the final text in it, with the settings, the media list and the working state, unless the send is still `open` |
| A send is still `open` when the post goes | the record is kept 180 days like any other; the same content goes after 7 days |
| A workspace is deleted | `channel.end` disconnects each channel once the 7 days are over, which the broker checks itself, and the network's grant is revoked; then every row the broker owns goes with it through the foreign keys, whichever role deletes the workspace |
| A person is erased | their authenticator secret goes with their row, or, when the row is kept, through the daily purge once its seed id is emptied; unfinished connects expire. The send record names no person |
| A webhook's replaced secret | emptied after its 24 hours by `workspace.tidy` |
| Short links | deleted after 90 days by `workspace.tidy`, or with their destination |
| A backup is restored | deleted secrets come back sealed. The daily retention removes them again; the deletion log names the channels Meta asked to empty in between, and `kronaut channel delete-data` empties them again |
| The delete call is lost | the daily run finds the row again |

180 days is longer than the 90 days a standing sign-off of ADR-0096 may last. #355 keeps a record at least as long as a sign-off for it can be used.

## Data

| Slice | Migration |
| --- | --- |
| 1 | role `kronaut_broker` |
| 3 | `channel_connects`; `has_client_secret`, `has_bot_token`; the broker's policy and guard on `provider_apps` |
| 4 | `destination_sends` and `destination_resends` for a re-send that is being prepared, `post_destinations.resend_send_id`, the foreign key from destination to channel and provider (`NOT VALID`, then validated), the copy of running sends |
| 5 | `user_totp_seeds`, `users.totp_seed_id`, the copy of the secrets; `auth_login_lookup`, `second_factor_missing`, `second_factor_clear` and `purge_instance_retention` know the new place; empties the old columns, takes the app's rights on them and drops the one-argument `auth_login_lookup` |
| 6 | takes the app's rights away as the table under [Guarded columns](#guarded-columns-and-tables) says; empties `post_destinations.provider_state` |

- Every slice adds the grants its actions need. Slices 1 to 5 take nothing away from the app, except the write to `public_send_at` in slice 4 and the old authenticator columns in slice 5.
- The old columns are dropped in a later release.
- `backup import` creates the new role like the other two, and empties `channel_connects`.

## Running it

- **Container `broker`:** hardened like the others, networks `db` and a new `broker_egress`, no published port. Secrets: `broker_database_url` and `kek_*`, nothing else. It gets the public and media URLs as settings.
- **Socket volume:** read-only in `app`, since connecting needs no write there; slice 1 proves that in a test. So the app can't replace the socket. The broker sets mode 0600, takes at most 64 connections, follows no link, and refuses to start if something other than a socket is in the way.
- **Image:** contains `/run/kronaut-broker`, owned by the container user, so the shared volume starts with the right owner.
- **`init-secrets.sh`** makes three files from one new password, also on an existing instance, where it keeps what is there: `postgres_broker_password` for the Postgres container's user, `broker_login_password` and `broker_database_url` for Kronaut's user. The script gives `postgres_*` files to Postgres alone, so `migrate` couldn't read that one.
- **The login:** a fresh database gets it from `postgres-init`. On an existing one that script doesn't run again, so `migrate`, which has the owner login, creates the login or sets its password from `broker_login_password`. Only `migrate` mounts that file.
- **Stopping:** the grace period is the app's 35 seconds. At start the broker removes a socket that a crash left behind, and only a socket, since the volume outlives the container.
- **Order:** `app` starts after `broker` is healthy, and `broker` after `migrate`.
- **Development and tests:** The e2e and verify instance (`apps/server/e2e/instance.ts`) starts both. The test instance runs the broker in the same process behind the same client and schemas, but under its own database role, so a missing grant fails a test.
- **Several KEKs** work as today; rotation keeps ADR-0021's rules. The `cli` container keeps its KEK for operator commands and backup import.

### Memory

- Before slice 1 and after slice 6, on the same machine: start the stack, connect one channel, leave it alone for 10 minutes, then read `docker stats --no-stream` five times a minute apart. The result is the sum of the medians.
- Both numbers go into the PR, with the machine and image named. The `< 250 MB` in the [architecture README](../architecture/README.md), the "about 400 MB" in the [self-hosting guide](../guides/self-hosting.md) and the container count (5 → 6) are set to what was measured, rounded up to the next 10 MB. The two documents must then say the same.
- `mem_limit` of the broker starts at the app's 1 GB, because uploads read whole videos. Slice 4 measures the largest allowed video on a network that takes uploads, and sets both limits from it. The broker caps the media bytes it holds in memory over all runs; a run that finds no room waits before it starts a `public` step, and at its deadline ends as `retry_wait`. The limit is measured at that cap, so parallel videos can't get the broker killed in the middle of other sends. Measured in slice 4: 384 MiB of media at once, a peak of about 800 MB, so 1 GB stays.
- An action without a network call should add at most 10 ms at the 95th percentile. Slice 1 measures it with `ping`, slice 4 with a refused `publish.run`.

## Permissions and security

- **No route, role or scope changes.** The app authorizes a request before it calls the broker, as today. No API key or agent gets a new power.
- **The broker trusts the app only for** which id is meant and who asked. It checks again what steers a secret.
- **Every network call goes through `packages/egress`,** with each provider's host list.
- **Logs:** action name, ids, duration and result code. Never inputs or answers.
- **The app's container has no `kek_*` after slice 6.** The app refuses to start if one is set, so an old compose file is noticed.
- **What was written before the upgrade is kept as it is.** So the guide says: if the app may have been compromised earlier, rotating the KEK isn't enough. Reconnect the channels, enter shortener keys and provider app secrets again, and create the webhooks anew. For everyone else existing secrets and backups stay valid. After slice 6, `kronaut broker-review` lists webhook hosts, shortener addresses and provider apps for the operator to look over.
- **Remote ids for analytics** come from a `confirmed` send record, found by the destination's id. The app can't pass one in. A post marked published by hand has none, as today.

### What waits for #355

Until ADR-0096 is built, the broker takes these from the app's tables: the content of a post, its schedule, its approval, the policy, and which of the workspace's channels it goes to. It checks that the content matches the destination's hash, not that a person allowed it. For networks that fetch media by link, the app still serves those bytes. "Send again" belongs here too (ADR-0108). The Security chapter says the same in slice 6, so nobody reads more into the broker than it does.

## Slices

An interactive session builds each slice as its own PR into `main` in this order. There are no TASK files, as in PRD-009: the work changes stored secrets, database rights, `docs/**` and `infra/**`, which a factory agent may not or should not change. After every slice `main` can be released.

**Slice 1: the process.** Role, login, container, socket, client, `ping`, the page in Settings → System, the lint and compose rules. Done when:

1. A fresh instance and an upgraded one both start with six long-running containers, and the app reaches the broker.
2. The compose check fails when anything but `broker` mounts `broker_database_url`, when anything but `migrate` mounts `broker_login_password`, when anything but `app` and `broker` mounts the socket volume, when `app` mounts it writable or the broker mounts `/data` writable, or when the broker mounts another login or `KRONAUT_SECRET`.
3. An unknown action, an unknown field and a line over 1 MiB are refused.
4. A call inside a transaction throws.
5. With the broker stopped, the app serves everything that needs no secret and says what is wrong. A broker that accepts a call and never answers ends in the deadline, and one that crashed starts again on the same volume. One whose event loop hangs ends itself and starts again.
6. The memory before the change is recorded.

**Slice 2: webhooks and the shortener's settings.** Done when:

1. Creating, rotating and changing the URL return a secret once; a changed URL ends the old secrets.
2. A changed shortener address without a key is refused.
3. An expired previous secret is emptied by `workspace.tidy`.
4. Deliveries carry the same headers and signatures as before, checked against the Standard Webhooks vectors.

**Slice 3: channels and provider apps.** Connecting, chat connect, picking, disconnecting, revoking, live options, capabilities, provider apps, Meta, credential retention. Done when:

1. Every row of the [connect table](#connecting-a-channel) and of the [change table](#every-outcome-of-a-change-to-a-guarded-value) that belongs here behaves as written.
2. Every provider connects through the broker in its fixture tests.
3. The public OAuth documents are served with the broker stopped.
4. `oauth-pending/v1` is gone.
5. An instance app with a secret can still change its status, as the app and as the broker. An eleventh connect in an hour to a server that is already registered works.
6. A second `meta.apply` for one request returns the number of the first.

**Slice 4: publishing.** Runs, checks, the send record, short links in posts, refreshing, analytics. It comes in two PRs. The first moves what runs beside publishing: the scheduled refresh, the short link job, click counts and analytics. The refresh and shortening code moves to `broker-steps/` in the second, with publishing itself; until then a publish run refreshes and shortens in the app, and analytics take a post's id on the network from its destination. Done when:

1. Every row of the tables for [sends](#every-outcome-of-a-send), [checks](#every-outcome-of-a-check), [refreshes](#refreshing-tokens) and the [upgrade](#publishing-during-the-upgrade) behaves as written.
2. The whole [reliability matrix](../reference/reliability-tests.md) passes against the broker, with a kill of the worker and of the broker before and after the write-ahead commit. No case sends twice.
3. The migration is tested with a part that was checked at least once, and with an old worker still running. A check of an `open` part finds its working state again afterwards, and a person can confirm and send it once more. A part whose first send was unclear and whose second was refused comes out as `open`, and a key can't schedule it. A chain with skipped parts, stopped halfway, goes on with its next part.
4. Scheduling a part that may be live asks for the confirmation on every route that schedules. For each such route and MCP tool, a test shows that a key and a connected agent can't give it.
5. Tests as a misbehaving app: a destination deleted and made again on another channel, one that names another provider, two runs at once with one attempt id, a media file changed before and between two reads, an old confirmation after a restore, a slow check that ends after a re-send, a re-send that dies before its write-ahead, a re-send that is still processing over two runs, a re-send after the first upload session has expired, and a refused re-send, after which a key's schedule sends nothing. Several videos at once stay under the memory cap. None sends a second time or opens a secret for another network.
6. If the live proof is already done, it is repeated.

**Slice 5: authenticator codes.** Done when:

1. Every row of [its table](#authenticator-codes) behaves as written, and PRD-009's tests stay green.
2. A person set up before the upgrade signs in with the same authenticator app.

**Slice 6: closing the door.** The app's rights and its KEK go, memory is measured, the docs say what is true. Done when:

1. As `kronaut_app`, reading any sealed column and writing any guarded one fails, one test for each entry of the guarded table.
2. The app starts without a KEK and refuses to start with one.
3. Tests that call the broker's client directly, as a misbehaving app would, get no secret back from any action and can't make one go to another host, provider app or account.
4. The secret canary passes over every answer and log line of both processes.
5. Only `infrastructure/credentials` and `actors/cli` import `@kronaut/credentials`, and only the broker tiers and `actors/cli` import `infrastructure/credentials`.
6. The memory budget in the docs matches the measurement.
7. `kronaut broker-review` lists every webhook host, shortener address and provider app, without a secret.
8. ADR-0095's "Enforced by" list, without the `doctor` check that comes with #355, exists as checks in CI.

## Rollout

- **Each slice** updates the chapters it changes, among them [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md), [Provider contract](../architecture/03-provider-contract.md), [Operations](../architecture/11-operations.md), [Code structure](../architecture/13-code-structure.md), [Scheduling flow](../architecture/14-scheduling-flow.md), [Repo layout](../architecture/02-repo-layout.md) and [Self-hosting](../guides/self-hosting.md).
- **Upgrading to slice 1:** run `init-secrets.sh` again, then the usual upgrade. Without the new secrets, compose stops and names the missing file; the guide's troubleshooting says to run the script.
- **Upgrading to the second PR of slice 4 and to slices 5 and 6:** stop the app first with `docker compose stop app`, then upgrade as usual. The guide says why: nothing may be sending while the records are copied. Posts due in those minutes go out afterwards, within the late limit.
- **Skipping releases** is fine: the migrations run in order with the app stopped.
- **Going back:** before the second PR of slice 4, by starting the older image. It can't read the revoke jobs of slice 3, so a channel whose job hasn't run by then keeps its access at the network until the person removes it there. From that PR on, only by restoring the backup from before the upgrade: an older image doesn't know the send records, the moved authenticator secrets or the smaller rights. The guide says so before the upgrade.

## Testing

- **Database tests** for every row of every outcome table, through the routes or the worker with the real broker behind them.
- **TEN-04** gets the exact list for `kronaut_broker` and the smaller one for `kronaut_app`. TEN-05 shows that the broker may run no definer function.
- **New ids** in [Security tests](../reference/security-tests.md), each added with the slice that tests it. `SEC-08` uses a fake network that echoes the URL, headers and body it got in its errors and in every field of a good answer, once with a secret across the length limit: `SEC-06 broker_only_reader`, `SEC-07 broker_fixed_destination`, `SEC-08 broker_answers_canary`, `PUB-03 send_record_no_silent_resend`.
- **Compose:** a test reads `compose.yaml` and holds the mount rules of ADR-0095.
- **Real sockets:** one test starts both processes and publishes to a fake network, with each of them killed at each step.
- **Playwright:** connecting a channel and publishing, as today, now through both processes.

## Technology

No new package. The socket uses `node:net`, the schemas Zod.

## Decisions

| Decision | Reason |
| --- | --- |
| One JSON line over the socket instead of HTTP | No route can be mistaken for a public one, and the rule that HTTP goes only through `packages/egress` stays simple |
| A tier in `apps/server`, not a new app | The broker needs the frozen content, provider registry and audit code that live there. The tier rule already keeps lower tiers from importing it |
| Actions that name a result, instead of an HTTP proxy that adds the token to the app's own requests | A proxy would be one small action, but the app would still choose each request, so nothing could hold "never sent twice" or "only to this account" |
| The next state comes from the send record in one function | Worker and reaper can't judge the same send differently |
| No action that only deletes an unused authenticator seed | The purge is needed anyway, and the unused secret opens nothing |
| Retry and backoff stay in the app | They need no secret, and the record alone decides whether a send may start |
| The send record has no foreign key to the destination | It must outlive a deleted post |
| The broker's record replaces `provider_state` instead of guarding that column | One place that only the broker writes is easier to prove than a guarded column in the busiest table |
| `status` of a channel and a provider app is guarded | It decides whether a secret is used |
| `has_*` flags are generated columns | They can't disagree with the value |
| A new secret on a changed webhook URL, with no overlap | ADR-0095's rule. An overlap would use the old secret with the new host |
| The app's rights go last, in one slice | Code that still uses an old path shows up in the slices before, not as a broken instance |
| "May be live" is read from the send record on every way to schedule | One rule for all of them, judged by the part that knows |
| The upgrade writes every record at once, with no later look at old columns | A fallback would trust what the app writes for as long as it exists |
| A `ping` before each claim | Otherwise an outage would use up a post's six attempts |

## Open questions

None. The one point that departs from ADR-0095's text, "Send again" before #355, is decided by ADR-0108.
