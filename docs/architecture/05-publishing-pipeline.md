# Publishing pipeline

**Rule: jobs only wake work up. The `post_destinations` row is the source of truth.**

## States (ADR-0007): 11 states, 37 transitions, enforced by `trg_dest_guard`

| From | To |
|---|---|
| draft | scheduled, canceled |
| scheduled | draft, publishing, awaiting_manual, blocked, failed, canceled |
| retry_wait | draft, publishing, blocked, failed, canceled |
| publishing | published, retry_wait, verifying, unconfirmed, failed, blocked, canceled (only while the current part isn't sent) |
| verifying | published, retry_wait, unconfirmed, failed |
| unconfirmed | published (verified/manual), scheduled ("send again", with a person's explicit duplicate acknowledgement), canceled. **Never back to publishing** |
| blocked | scheduled, draft, failed, canceled |
| failed | scheduled, draft, canceled |
| awaiting_manual | published (user marks as done), canceled |
| canceled | draft |
| published | terminal, immutable |

**Derived values (no state of their own):**

- pending approval = draft + an open `approval_request`
- queued = scheduled ∧ `run_at ≤ now`
- needs action = unconfirmed ∪ failed ∪ blocked ∪ awaiting_manual

**`state_reason` codes** (FK to `destination_state_reasons`; the seed rows in `packages/db/schema/v1.sql`, plus migrations `0009_reply_chains` and `0069_part_delays`, are the list):

| State | Reasons |
|---|---|
| `draft` | `approval_voided`, `unscheduled`, `rejected` |
| `retry_wait` | `transient_error`, `rate_limited`, `interrupted_safe`, `provider_processing`, `absent_verified`, `auth_refreshed`, `chain_next`, `part_waiting` |
| `verifying` | `ambiguous_response`, `interrupted_after_send`, `provider_processing`, `late_finalize` |
| `unconfirmed` | `ambiguous_response`, `interrupted_after_send`, `verify_inconclusive`, `verify_window_elapsed` |
| `failed` | `permanent_error`, `attempts_exhausted`, `late_window_exceeded`, `media_processing_timeout`, `rate_limit_beyond_deadline`, `async_give_up`, `thread_incomplete` |
| `blocked` | `account_needs_reauth`, `account_disconnected`, `account_disabled`, `app_credentials_invalid`, `policy_denied`, `entitlement_exceeded`, `refresh_token_lost`, `restore_quarantine`, `account_out_of_scope` |
| `canceled` | `user_canceled`, `workspace_deleted`, `account_purged`, `skipped_manual` |

## Steps

**Lock order:** a transaction that needs the workspace to stay open or closed (a series, evergreen or feed run, and closing, undoing, stopping or deleting a workspace) locks its row first. Only a person's session and the memberships come before it: closing and undoing lock those two as every write of a person does, and the final delete locks the memberships. Then every transaction that changes a destination's state (schedule, unschedule, cancel, claim, write-ahead, finalize, reaper, sweeps) locks the post `FOR NO KEY UPDATE` (or `FOR UPDATE`, as `trg_revision_provenance` does) **before** it locks or updates the destination. `trg_publish_summary` then re-locks a row the transaction already holds. A writer that updates the destination first can deadlock (`40P01`) with one that holds the post. A transaction takes all the videos it uses in one statement and in the order of their ids, after the posts and the channels' queues, so two transactions with the same videos never wait for each other in a circle. So a series run, an evergreen run and a feed run that schedules its approved posts use one transaction for each post, and a CSV import takes the media of all its rows before the first row. A converted upload is locked first and the video it may be a copy of second, with `FOR NO KEY UPDATE`, which waits for a post that uses the video only while that one takes a moment out of it. That upload is the one exception to the order. So whoever uses several videos and may wait for one takes them all `FOR KEY SHARE` first. Once it has them all, it takes those that it changes `FOR NO KEY UPDATE`, again in one statement and in the order of their ids, and only those that are converted. `FOR UPDATE` is for one video, whose storage key is locked first, or for several with `SKIP LOCKED`. Otherwise two such transactions, or one of them with the upload and a draft that has both the upload and another of its videos, could wait for each other in a circle. An edit in the library and an AI label take the medium `FOR NO KEY UPDATE`, which doesn't wait for a post that only uses it. Only a delete in the library and the purge take a stored medium `FOR UPDATE`, and they take the storage key of its file first. So no two of them queue for one row, and a repeated upload or a brand image, which has that key too, never queues behind one. Otherwise a request that needs the row could queue behind one that waits for a draft, which waits for something that the request has. A draft whose cover is a moment of a video stores a picture. It takes the pictures' storage keys after its post and before any medium, and it holds the pictures that are there already in one statement with its other media. Once it has them all, it takes the videos of its moments `FOR SHARE`, so that an AI label being set on one waits and then reaches their pictures, and after them the pictures `FOR NO KEY UPDATE`, each in one statement and in the order of their ids. An AI label on a video or a photo also changes the pictures made of it, by trigger. Whoever sets one on a stored medium locks that medium and then takes all those pictures `FOR KEY SHARE`, in one statement and in the order of their ids (`actors/media/labelled.ts`), before it changes any. A brand image takes the storage key of its file before it locks the photo it is made of, because a label on the photo's video waits for that photo while it holds the images made of it, and a purge that has the key waits for one of those. Whoever has the key of a picture never locks a post after it, but a delete in the library has it and waits for a draft that holds the picture. So a draft that held a medium first and then waited for the key could close a circle with that delete. A run may create posts after it took the queues, because nobody else can hold a post that isn't there yet. So a feed run puts its new posts into one transaction, which takes the queues of all the feed's channels first; those posts have images only. Erasing a reviewer and erasing a deleted post change the same comments and votes, each in an order of its own, so both first take one advisory lock per workspace (`lockErasing`), after the workspace row and before any post, review link, comment or vote.

1. **Schedule:** in **one transaction**, freeze the revision, run `authorize()`, then call `graphile_worker.add_job('publish', {workspaceId, id}, run_at, job_key='dest:<id>', job_key_mode='replace', max_attempts=1)`. If the enqueue fails, the request fails; there is no silent success.
2. **Claim (CAS):**
   - `UPDATE … SET state='publishing', lease_until=now()+120s, claimed_attempt_id=$a WHERE id=$1 AND state IN ('scheduled','retry_wait') AND version=$2 AND run_at<=now()`.
   - The job payload is `{workspaceId, id}` (ADR-0046). The claim runs in `withTenant(workspaceId)` as the `system` database actor.
   - `ux_dest_inflight` allows one in-flight destination per account. A `23505` on it means the account is busy:
     - the claim transaction rolls back and the destination stays `scheduled`;
     - a separate transaction re-enqueues the job with the same `job_key` 15–30 s later (crypto jitter). `replace` retires the running job without a queue retry and inserts the new one;
     - the busy check does not count as an attempt;
     - if the re-enqueue is lost, the due sweep picks the destination up.
   - Zero rows → no-op, so duplicate or stale jobs are harmless.
   - A heartbeat renews the lease every 30 s.
   - The claim re-runs `authorize()` as the principal that scheduled, never as `system` (which `authorize()` always denies):
     - a trigger records that principal in `scheduled_by_user_id` / `scheduled_by_grant_id` from `app.actor` each time a user or grant schedules or reschedules, and clears it on unschedule and on cancel. A cancel keeps it while the [cover](#covers-of-live-videos) of a live video waits;
     - the claim rebuilds it from the current membership or grant and calls `authorize(principal, 'posts:schedule', …)`. The `approval` input is `approved` when the destination is bound to an approved request; otherwise it comes from the post's current combined policy (ADR-0059): `exempt` or `missing`;
     - any decision other than allow is `blocked/policy_denied`. That covers a `deny` (a member who left, a revoked, expired or paused grant, a missing scope) and a `require_approval` (a tightened approval policy, ADR-0042).
   - The table has no `publishing → draft`, so every pre-check runs while the row is still `scheduled` or `retry_wait`, in the claim transaction, with the post locked and then the destination locked. The first match wins:

     | Check | Outcome |
     |---|---|
     | `instance_state.publishing_paused` | no-op: the job ends and the row stays put |
     | a [restore](#restore-quarantine-adr-0020) holds it (`restore_held`) | `blocked/restore_quarantine` |
     | a cancel was asked for (`cancel_requested_at` set) | `canceled/user_canceled`; open items become `skipped` |
     | `delivery_mode = 'reminder'` | `awaiting_manual` |
     | past the late limit (`deadline_at`), before the main item is live or once a delayed part is involved (see [Delays](#delays)) | `failed/late_window_exceeded`; `failed/thread_incomplete` once the main item is live |
     | bound to a request, live, and the part was due more than 7 days after `published_at` ([ADR-0104](../adr/0104-replies-and-comments-can-wait.md)) | `blocked/policy_denied` |
     | account `needs_reauth` / `disconnected` / `disabled` | `blocked/account_needs_reauth` / `account_disconnected` / `account_disabled` |
     | bound to a standing approval (`standing_approval_id` set) and its cover no longer holds, or the agent may no longer schedule ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md)) | `draft/approval_voided`; `blocked/policy_denied` once the main item is live ([ADR-0085](../adr/0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md)) |
     | `authorize()` is not allow | `blocked/policy_denied` |
     | the frozen revision can't be read | `failed/permanent_error`, `last_error_code = 'snapshot_invalid'` |
     | bound to a request (`approval_request_id` set) and the payload about to be sent, re-hashed from the frozen revision, ≠ `approval_request_destinations.content_hash` | `draft/approval_voided` |
     | the provider isn't installed | `failed/permanent_error`, `last_error_code = 'provider_unavailable'` |
     | the provider asks for consent ([ADR-0087](../adr/0087-tiktok-posts-need-a-persons-consent.md)) and no counted consent passes its schema | `draft/approval_voided` |
     | `validate()` errors not in `preflight_acked_codes`, except those about a cover that the network takes only afterwards | `failed/permanent_error`, `last_error_code = 'preflight_invalid'` |
     | all pass | CAS to `publishing` |
   - A claim that reaches `publishing` inserts a `publish_attempts` row and increments `attempt_count`. A re-claim after `retry_wait/provider_processing` is recorded with `counted = false` and does not increment it. A lease the reaper expired still counts, so a post that keeps crashing workers runs out of attempts.
   - On the first claim, every publish item gets a `destination_items` row. A `thread` item on a post type without `thread`, or past its `thread.maxItems`, and a `comment` item on a post type without `comment`, are stored as `skipped`. Each claim sends one item: the lowest position that is not `confirmed` or `skipped` (see [Reply chains](#reply-chains)). Finalize marks it `confirmed` with its remote id, and a `sending` item becomes `failed` when the destination fails or blocks and `unconfirmed` when it ends `unconfirmed`. A later claim, and send again, reset `sending`, `unconfirmed` and `failed` items to `pending`; `skipped` stays. An item whose part may be live says so whatever happens to the destination: it stays `sending` while that waits for a try or a confirmed re-send, or is `failed` or `blocked`, and becomes `unconfirmed` when it is canceled. The item's state is what the app shows. Whether a part may be sent is decided by its [send record](#send-record) alone.
3. **Ask the broker:** the worker calls `publish.run` with the ids of the destination and its attempt, the part's position, the consent and a signed link per media file ([Provider contract](03-provider-contract.md)). It holds no token, and no transaction is open during the call. The broker reads the rest itself, renders the text and stores it in the send record, opens the credential, and calls the provider. It keeps the provider's working state after each step (upload → container → publish). A media file must have the SHA-256 the frozen content names, at every read, or the run ends `snapshot_invalid`; a link must lead to that very file. A link the worker couldn't sign ends the run as a fault that is tried again. The bytes of all runs together stay within 384 MiB, and a run that finds no room waits.
4. **Write-ahead (ADR-0008), in the broker:** before any step whose effect is `public`, one transaction locks the post, the destination and its send records, and opens the record. It does so **only if** the destination is `publishing` with this attempt and a live lease, no cancel was asked for, the workspace isn't [closed](../../GLOSSARY.md), publishing isn't paused, the record still belongs to this run, and channel and provider app are active. Otherwise the step is **not sent** and the answer names the reason:
   - `canceled` → `canceled/user_canceled`. Finalize also re-reads `cancel_requested_at`: a run that ends in `retry_wait`, `failed` or `blocked` without a send becomes `canceled/user_canceled` (side effects still apply). In a closed workspace the reason is `workspace_deleted`;
   - `lease_lost` or `fenced` → the worker closes its attempt and writes nothing else; the reaper or the newer attempt goes on;
   - `paused`, `running` (an earlier run is still alive) or `stopping` → `retry_wait`, not counted;
   - `channel`, `app` or `no_credential` → `blocked`.

   When an earlier try of the same schedule left the part in doubt, `canceled` leads to `verifying` and the last line to `unconfirmed`. For a confirmed re-send `canceled` leads to `unconfirmed` ([Send record](#send-record)).

   The worker renews the lease meanwhile. When it loses the lease or dies, the connection closes: a run that hasn't sent yet ends there, and one that has goes on and records its result.
5. **Finalize** reads the send record, and `nextState` (`steps/publish/next-state.ts`) turns the record and the broker's answer into the next state. The worker, the reaper and the check all use that one function. In one transaction (post locked first, retried on `40P01`/`40001` and when no database connection comes free in time so a recorded send is never dropped), fenced by `claimed_attempt_id = $me` (an expired lease alone does not fence it out): destination state, remote_id/url, attempt outcome, audit event, webhook event + deliveries, media GC marks. `last_error_code` and `last_error_message` hold the error that comes with the next state, if it has one. Without one, `verifying`, `unconfirmed` and `failed` keep what is stored, so a post that a check ends still says what its last try ran into. Every other next state empties them, and so does a part that turns out live, a new schedule, and marking the post as published. `posts.publish_summary` is not written here; `trg_publish_summary` derives it (see [Partial success](#partial-success)).
   - If the reaper already moved the row to `verifying/interrupted_after_send` and it still carries my attempt id, a `published` outcome goes straight to `published` (`resolution = 'api'`); any other outcome is only recorded on the attempt and the row stays `verifying`.
   - If another attempt has claimed the row since, the outcome is recorded on my attempt row only. Reconciliation promotes it later.

## Send record

`destination_sends` has one row per part, written by the broker only ([PRD-010](../specs/PRD-010-credential-broker.md), [ADR-0108](../adr/0108-send-again-until-signed-publishing.md)). It says what a part said, to which channel, and one of:

| State | Meaning | Who may send the part |
|---|---|---|
| `ready` | not live: never sent, refused by the network, or proven absent | the next run |
| `open` | may be live | nobody, until a check settles it or a person confirms one more send. After an `unproven` refusal also the same schedule |
| `confirmed` | live, with id and link | nobody |

- Opening a part gives it a new `send_id`. A person's "send again" stores that id in `post_destinations.resend_send_id`, and the broker sends an `open` part once more only while the two match. The public step replaces the id, so a confirmation is good for one send.
- **An `unproven` refusal** (the upload limits of YouTube, a temporary error of Instagram, a video that LinkedIn still waits for) doesn't show by itself that nothing went out. The part stays `open` with that refusal, also after a later one that proves itself. The same schedule, told by `frozen_at` and the content hash, tries again and hands over the working state, so YouTube and Instagram are asked about the earlier send first. Once that schedule ends, it can't end as "not sent": where it would fail or be canceled in a run, also by the reaper, it goes to `verifying`, and where it would be blocked, to `unconfirmed`. A check that finds the part absent settles the doubt, and then the last refusal decides: a `permanent` one fails, and a limit keeps its time. A post that the claim stops, or that a person stops, keeps its end. Either way, scheduling it anew asks a person, and an API key can't take it back ([Security](06-security.md)).
- A part that was sent more than once never becomes `ready` again: a refusal of the last send says nothing about the one before.
- A re-send is prepared in `destination_resends`, from an empty working state, and takes the place of the record at its write-ahead. Until then the record still describes the first send, so a re-send that is stopped before it ends `unconfirmed`, not `canceled`.
- The row outlives its destination. A destination that is deleted and made again under the same id, or that changes its channel, meets its old record.
- `publish_attempts.public_send_at` stays as the time of the send, for people to read. The broker writes it, and nothing decides by it.
- `workspace.tidy` empties the text, settings, media and working state of a part whose post is gone, an `open` one after 7 days, and deletes the row 180 days after its last send, or at once when no send ever started. The daily `webhook_retention` task calls it.

## Errors

"Sent" means that the part's public step has started.

| Error | Handling |
|---|---|
| `transient` / `rate_limited` | `retry_wait`: exponential backoff with full jitter (30 s → 30 min, crypto randomness) within `deadline_at`. With `attempt_count ≥ 6` → `failed/attempts_exhausted`. A next `run_at` past the deadline → `failed/late_window_exceeded` + notify. After an `unproven` refusal both go to `verifying` instead ([Send record](#send-record)) |
| `rate_limited` with `retry_after` | `retry_after` is capped at 24 h from now (`RESET_CAP_MS` in `steps/publish/backoff.ts`), and the capped value is stored; then `run_at = max(retry_after, backoff)`; a `retry_after` past `deadline_at` → `failed/rate_limit_beyond_deadline` (for the Mastodon status call, only when the deadline is under 50 min away; see below). A later item before the first delay has no deadline, so each of its waits lasts at most 24 h, and once its 6 attempts are used it ends `failed/thread_incomplete` ([Reply chains](#reply-chains)) |
| `pending` before the part is sent | `retry_wait/provider_processing`, `run_at = now + pollAfterMs`; the next run calls `publish()` again with the working state the broker kept. Past the manifest's `async.giveUpAfterMs` since the network first said that it is processing → `failed/async_give_up` |
| `pending` after it | `verifying/provider_processing` |
| `auth_expired` | the broker refreshes in the same run, then one retry; for a token that was just renewed → `blocked/account_needs_reauth` |
| `auth_revoked` (confirmed) | `blocked/account_needs_reauth` + `channel.needs_reauth`. The same transaction sets `social_accounts.status = 'needs_reauth'` and opens (or bumps) a `channel_incidents` `auth_revoked` row, both only if the account is unchanged since it was read |
| `app_config` | `blocked/app_credentials_invalid`; sets `provider_apps.status = 'misconfigured'` and, for an instance app, opens a `provider_app_incidents` row (instance-level); a workspace's own app (ADR-0067) gets no incident. Never flags the account |
| `auth_*` / `app_config` after the part is sent | `unconfirmed/ambiguous_response` with the same side effects: the record stays `open`, because the post may be live |
| `permanent` | `failed` with a localised message ([Frontend](08-frontend.md)) |
| `duplicate` | `published` if a remoteId is known, otherwise `verifying` |
| `ambiguous` before the part is sent | `retry_wait/interrupted_safe` |
| `ambiguous` after it (not for a [cover](#covers-of-live-videos)) | `verifying` → the manifest's `verify.mode` decides `published` or `unconfirmed`. Verifiers: Mastodon reads the account's recent statuses (`list_recent_match`, read-only; matched on the uploaded media ids, else the plain text; a list longer than the 40 asked for, or a text to compare with more than 100 combining marks in a row, is inconclusive), Bluesky deterministic rkey, IG/Threads container status (`status_by_ref`), YouTube the resumable upload session's status (`status_by_ref`: completed is found, incomplete is absent and the retry resumes the session, 404 is inconclusive), Pinterest the board's Pins (`list_recent_match`: exactly one Pin created after the send with the same title, description and link is found, anything else is inconclusive), X the account's 10 newest posts (`list_recent_match`: exactly one post created at or after the send second whose text, with each `t.co` link put back as its `expanded_url` and the media link dropped, equals the sent text, and which replies to the chain's previous post for a reply, is found; anything else is inconclusive). Every Mastodon send carries an `Idempotency-Key` that names the destination and what goes out (kept 1 h by the server), so a re-send of the same content within the hour returns the original status instead of a duplicate, and an edited one is a new status |
| A read fails after a successful send | Never reaches `plan()`: the provider wraps the read in `afterSend()`, so the destination still ends `published`, at worst without the permalink |

A retry after a send needs a proof that the next try is safe, which only `steps/publish/plan.ts` mints, and only from a witnessed input: a refusal or an absence that the send record holds. An `unproven` refusal is good for the same schedule only ([Send record](#send-record)). A provider returns `transient` or `rate_limited` after its public step only for an answer that the call's refusal list names, with its basis; any other answer is `ambiguous` ([Provider contract](03-provider-contract.md)). A first comment on Instagram or Facebook has no list, so it is never resent after the send: a throttled or ambiguous comment goes to `verifying`, and since neither network can look a comment up, it ends `unconfirmed`. A Mastodon rate-limit reset on the public status call is capped at 50 minutes, so the first resend after a 429 stays inside the hour its `Idempotency-Key` is kept. That step therefore fails with `rate_limit_beyond_deadline` only when the deadline is under 50 minutes away; a reset hours away otherwise ends in `attempts_exhausted` (`thread_incomplete` for a later chain item) or `late_window_exceeded`. Mastodon media uploads and analytics keep the real reset. A value is witnessed where it enters the pipeline, with a function of its own from `steps/publish/evidence.ts`: what the broker answered before a send (`witnessBrokerAnswer`) and what it wrote down about one (`witnessSendRecord`), both in `next-state.ts`, and the second one also in `verify/verify-decision.ts`. Each freezes the value and records its source, and minting the proof refuses any value that was not witnessed or is of the wrong source or kind ([`plan.test.ts`](../../apps/server/src/steps/publish/plan.test.ts)). Outside tests, only these two files and `plan.ts` may reach `evidence.ts`; [`tools/lint/witnesses.ts`](../../tools/lint/witnesses.ts) holds that as a text check against careless edits, not deliberate bypasses, and its test lists the cases.

## Lease reaper

The reaper runs every minute with a 30 s grace. It reads the send record of an expired lease's part:

- **the record is `open`**, by this run or without an `unproven` refusal of the same schedule → `verifying/interrupted_after_send`. The attempt stays open, so a worker that is only slow can still close it; the verifier closes it before its own attempt (`ux_attempt_open` allows one open attempt per destination).
- **the record is `confirmed`** (the broker finished the send without the worker) → `published`, or on to the next part.
- **the network refused this attempt's send** → what the refusal says, as finalize would have done.
- **nothing was sent by this run, and an `unproven` refusal of the same schedule left the part `open`** → the next try as below, but `verifying` instead of `failed` or `canceled`.
- **nothing was sent**: the attempt is closed as `interrupted`, then:
  - `restore_held` set → `blocked/restore_quarantine`, whatever else is set ([Restore quarantine](#restore-quarantine-adr-0020));
  - `cancel_requested_at` set → `canceled/user_canceled`, or `canceled/workspace_deleted` in a closed workspace;
  - otherwise `retry_wait/interrupted_safe` with backoff, or `failed/attempts_exhausted` / `late_window_exceeded`.

## Verifier

Every transition into `verifying` (finalize, lease reaper) enqueues a `verify` job keyed `verify:<id>` in the same transaction. The reconciliation cron re-adds a missing one for every `verifying` row (`job_key_mode='preserve_run_at'`). While publishing is paused, the job does nothing and the sweep returns no rows; a check that returns during a pause is recorded, and the row is left as it is. A `verify` attempt opened less than the egress timeout + 30 s ago means another run is in flight, so a second run does nothing. Each run locks the post, then the destination, and:

1. **Reads the send record.** One that is no longer `open` settles the destination at once, as finalize would have: `confirmed` → `published`, `ready` → what its refusal says (`verifying → blocked` is not a transition). An attempt that is still open is closed as `interrupted`.
2. **Polls** a `provider_processing` row if the provider has `poll()`. The broker asks (`publish.check` with `poll`):
   - `published` → `published` (`api`);
   - `pending` → check again after `pollAfterMs`;
   - past the manifest's `async.giveUpAfterMs` (else `verify.windowMs`), counted from the moment the network said that it is processing the upload → `unconfirmed/verify_window_elapsed`, never `failed`. The worker waits at most 30 minutes for a whole run. When they end after the public step has started, the row is `verifying/interrupted_after_send` instead: it is verified as in step 3, and its `verify.windowMs` counts from the public step. When they end before it, the run is tried again.
3. **Verifies** everything else by `verify.mode`, with `publish.check`. The broker asks from what the record says was sent, not from the destination's present content, and writes only if the record still holds the same send and no run for the destination is alive. Its context refuses every `public` step and all media. Each run inserts one `publish_attempts` row with `kind='verify'` and `counted=false` (`attempt_count` is unchanged):

   | Case | Result |
   |---|---|
   | mode `none`: the broker asks no network and only says whether the run that sent it is over | `unconfirmed`, keeping the verifying reason when it is a valid `unconfirmed` reason, else `ambiguous_response` |
   | `found` | `published`, `resolution='verified'`, `verified_at` |
   | `absent` with `idempotency_key` / `deterministic_id` / `status_by_ref` | `retry_wait/absent_verified`, or what an earlier refusal of the schedule says; `unconfirmed` when the part was sent more than once |
   | the destination names another channel, or says something else than what is live | `unconfirmed/verify_inconclusive` |
   | the run that sent it is still alive in the broker | check again in a minute |
   | the broker is down, or the record's text was cleaned up | check again at the backoff, as below; under mode `none` a broker that is down is asked for 10 minutes after the send |
   | the channel or its provider app is switched off | nothing is asked; check again at the backoff, as below |
   | `absent` with `list_recent_match`, `inconclusive`, or an error from `verify()` (no account side effects) | check again at the backoff with jitter, capped at the window end |
   | `verify.windowMs` since the send elapsed | `unconfirmed/verify_window_elapsed` |
   | provider missing from the registry | `unconfirmed/verify_window_elapsed` |

The broker flags the channel or the app in the same run that got the refusal, only while the credential is still the one it used. Transitions into `published`, `unconfirmed` and `failed` are audited.

## Token refresh (ADR-0009)

1. Acquire `account_credentials.refresh_lease_until/owner` (60 s) by CAS. The HTTP call runs outside any transaction.
2. Persist the new token with `WHERE version=$v AND owner=$me` **before first use**, with up to 5 DB write retries.
3. Waiters poll `version`.

If a crash loses a single-use token (Bluesky), the destination goes to `blocked/refresh_token_lost` and a `channel_incidents` row is created. The proactive refresh sweep runs every 5 min for tokens expiring within `warnLead`; `channel.expiring` fires when a credential won't be renewed in time (see Expiring below).

Phase 0 rules:

- **Triggers:**
  - **The `credential_refresh` cron (5 min)** sweeps in two passes, each reading the sweep function's full 1000-row window (capped at 7 days) and logging a full window at warn. The app picks the rows and asks the credential broker for each with `credential.refresh`; the broker checks again whether the row is due, refreshes it, flags what was refused and sends the warnings. While the broker is down, the run ends at once and every row waits for the next one:
    - **Refresh pass**, lead `max(15 min, warnLeadMs of providers that can refresh)`. It handles only providers that can refresh and skips other rows.
    - **Warning pass**, only when some registered provider can't refresh, with lead `max(warnLeadMs of those providers)`. It handles only those providers' rows, without any provider call. A row whose account already has an open `auth_expiring` incident is skipped by one cheap query before the credential is decrypted.

    The refresh pass refreshes a credential when:
    - its access token expires within 15 min;
    - under `self_refresh`, its access token expires within `warnLeadMs`;
    - under `rotating` or `single_use`, its refresh token expires within `warnLeadMs`.

    Refresh kind `none`, or a runtime without `refresh()`, is never refreshed. A credential whose provider app is not `active` is skipped without a provider call and without a lease; claim blocks its destinations.

    The refresh pass refreshes every due row in its window, so rows that come back without being due can't crowd out due ones.
  - **The publish path.** A token that is over, or ends within a minute, is renewed before anything is sent, because a network that refuses it only at the public step would leave the post in doubt. The same run then goes on with the new token, and a network that refuses that one too blocks the destination without another renewal. Without a new token it ends like an `auth_expired`: when the network can't renew for the moment, the destination waits for its next try, or fails on its last one, even if the old token has seconds left, because it could end in the middle of the send. This holds for the run claimed from `auth_refreshed` too, whose token can end while the broker is down. An `auth_expired` before the public step makes the broker refresh inside the same run, while the worker still renews the destination's lease. The destination then goes to `retry_wait/auth_refreshed` with `run_at = now` (the attempt limit and deadline still apply). A second `auth_expired` on the run claimed from `auth_refreshed` goes to `blocked/account_needs_reauth` as before.
- **Lease:**
  - The owner is `<workerId>:<uuid>`. The CAS takes the lease only when it is free or expired, and only at the version the caller read.
  - An expired lease that is still set means the previous holder died without persisting or releasing: a **takeover**.
  - The cron skips a credential that is already leased. The publish path waits, polling `version` every second for up to 60 s.
  - A version newer than the one the caller read means another holder already refreshed, so there is no provider call.
- **Persist:** an update `WHERE version = $v AND refresh_lease_owner = $me` bumps `version`, sets `updated_at` and clears the lease. DB errors are retried up to 5 times. If every try fails, or the fence misses, the lease is left to expire, an error is logged and the result counts as `transient`; the token in memory is never used. Saving locks the channel. When it was disconnected meanwhile, the new token isn't saved but revoked at the network, the lease is cleared, nobody is warned, and the result counts as `skipped`.
- **Outcomes:**

  | Refresh result | Lease | Publish path | Cron |
  |---|---|---|---|
  | New credentials persisted, or another holder refreshed | cleared | the same run goes on when it refreshed before the send; `retry_wait/auth_refreshed` after an `auth_expired` | nothing |
  | `auth_revoked` / `auth_expired` | cleared | `blocked/account_needs_reauth` + an `auth_revoked` incident | the same account side effect |
  | the same, after a takeover, under `rotating` / `single_use` | cleared | `blocked/refresh_token_lost` + a `refresh_token_lost` incident | the same account side effect |
  | `app_config` | cleared | `blocked/app_credentials_invalid` + the app side effect | the app side effect |
  | `transient` / `rate_limited` / `permanent` / `duplicate`, a wait that timed out, a missing row | cleared if held | `retry_wait/transient_error` | retried next run |
  | `ambiguous`, or a thrown error, under `rotating` / `single_use` | **kept until it expires**, so the next holder sees a takeover | `retry_wait/transient_error` | retried next run |

  A thrown error is mapped with `toProviderFailure` using effect `public` under `rotating` / `single_use` (sending the request may have used up the token) and `private` otherwise. Account side effects use the version fence at the version the refresh started from, so a credential another holder replaced is never flagged. The refresh HTTP call gets its own abort signal and is not aborted when the destination lease is lost.
- **Relevant expiry:** the refresh token's end under `rotating`, `single_use` and `reusable`, and the access token's under `self_refresh` and `none`. One table (`limitedByRefreshToken`) decides it for both the Expiring rule and the shown expiry, so a new refresh kind doesn't compile until it is added there.
- **Expiring (`auth_expiring`):** uses the relevant expiry; a `reusable` credential is never expiring. A credential is expiring when that expiry falls within:
  - `warnLeadMs`, if it can't be refreshed (refresh kind `none`, or no `refresh()`), checked by the warning pass;
  - half of `warnLeadMs`, if the refresh pass's refresh didn't renew it (`transient`, `skipped` or `app`), so one failed run doesn't warn. A `rejected` refresh already flags the account `needs_reauth` and doesn't count.

  A `reusable` refresh token usually has no known end. A grant the user gave for a limited time does have one (`refresh_expires_at`), but it raises no warning either: the user chose that end at consent. Either way, a dead refresh token shows up as `auth_revoked` at the next refresh, and a broken OAuth client as an `app_config` incident.

  An expiring credential opens one `auth_expiring` incident per account (`ux_incident_open`). Only a newly opened incident writes `channel.expiring` and its notification and sets `notified_at`; the insert is `ON CONFLICT DO NOTHING`, so an open one is left untouched (`occurrences` stays 1). A persisted refresh resolves the open incident in the same transaction, and a reconnect resolves it with the other credential incidents. The next expiring spell opens a new incident and warns again.
- **Shown expiry:** the channel list's `accessExpiresAt` is read from the current credential (the one of the manifest's `auth.kind`), so every persisted refresh moves it. It is the relevant expiry, shown under `reusable` too. It is null when the credential records no such end: Bluesky records no refresh-token end, so its channels show no expiry and never raise `auth_expiring`. The expiry columns on `social_accounts` are a connect-time copy and are not read.

## Channel signature

A channel may have one saved text as its signature. It's added when the post is frozen, so shared text stays shared and no variant is forked.

- **Freeze:** the destination snapshot gains an optional `signature` doc, read from the channel's saved text at freeze. `SNAPSHOT_V` stays 1, and the key is left out when there's no signature, so older rows parse and hash as before.
- **Render:** `resolveDestination` appends it to the `main` item as new paragraphs after the text. The content hash, preflight, the approval comparison and publishing all read that result, so `CONTENT_HASH_V` doesn't change. Thread items can be skipped, so only the `main` item gets it.
- **Blank text:** a `main` item with no text gets no signature, so a signature can't make an empty post valid.
- **Opt-out:** `post_destinations.skip_signature`, set through a destination's `skipSignature`. A duplicate, a series occurrence and an evergreen copy keep the flag and use the channel's signature at their own freeze.
- **Frozen is frozen:** changing or removing a signature leaves a frozen destination alone, and the re-hash at claim still matches. Rescheduling freezes again and takes the current one; if that changes the hash, the approval rules apply as for any content change. Send again keeps the frozen signature, so its hash and binding hold.
- **Read copy:** `post_destinations.frozen_signature` holds the same doc for reading, so the post page shows what was frozen. A draft under review isn't frozen on its row, so `approval_request_destinations.frozen_signature` holds the copy for an open request, and an approver sees that one. The snapshot stays the source for hashing and publishing, and send again reads `frozen_signature` to freeze the same text again.
- **Agents:** a grant changing `skip_signature` marks the post `agent_dirty`, and `trg_dest_guard` refuses the change on a frozen destination without a new freeze. A signature change doesn't clear agent authorship, and no other change does ([ADR-0100](../adr/0100-agent-content-stays-agent-content.md)).

## Reply chains

The engine publishes a destination's items one at a time, in position order, one claim and one `publish` call each, with `retry_wait/chain_next` between items, or `retry_wait/part_waiting` before an item with a delay ([ADR-0055](../adr/0055-reply-chains-and-first-comment.md), [ADR-0104](../adr/0104-replies-and-comments-can-wait.md)). Every `destination_item` has its own state:

- `pending | sending | confirmed | unconfirmed | failed | skipped`
- Resume continues from the last confirmed item and never re-sends a confirmed part.
- An unconfirmed middle item stops the chain and moves the destination to `unconfirmed`.
- A later item that fails moves the destination to `failed/thread_incomplete`; it keeps the main post's link, and send again resumes from the first unconfirmed item.
- Each claim sends one item, with `publish_attempts.item_position` set and only that item marked `sending` at its write-ahead. `input.items` holds that item, `input.chain` the parts before it that the send records call live (`{position, role, remoteId, anchor}`), and `input.state` this part's own working state. A `comment` item takes its step effects from `comment.steps`.
- A confirmed item records its `remote_id`, `remote_url`, `anchor` and `reply_to_remote_id` (the previous confirmed item's remote id; null for `main`). The broker empties the part's working state. Confirming `main` sets the destination's `remote_id`, `remote_url` and `published_at`; later items never overwrite them. `published_at` and `confirmed_at` are the `settled_at` of the [send record](#send-record), so they stay right when the app reads the record late. A part that a check found counts from the check, because not every network says when a post went live.
- While items are left, the destination goes to `retry_wait/chain_next` with `run_at = now` and `attempt_count = 0`, and is enqueued at once (an item with a delay waits first, see [Delays](#delays)); the next claim is counted, so each item gets at most 6 sends. A `pending` item's give-up clock starts when that item's latest counted attempt ended, so neither the wait for memory nor the upload uses it up. After the last item it goes to `published`. A late confirmation on an `unconfirmed` destination confirms the item and leaves the destination `unconfirmed`, since `unconfirmed → retry_wait` is not a transition.
- Once `main` is confirmed, neither the claim's late check nor `deadline_at` in retry planning (publish, verify, reaper) applies until the first delayed item: the chain up to there runs past the deadline.
- Any `failed` outcome on a later item, including `attempts_exhausted` and a claim-time failure such as `preflight_invalid`, marks that item `failed` (one that may be live stays `sending`) and gives `failed/thread_incomplete`; the items after it stay `pending`. The `destination.failed` payload then carries `failed_item_position`. Everything else plans as for a single post.
- A destination with a `confirmed` item is live. Unschedule, and an edit that would thaw or remove it, answer 409 `destination_live`, so progress is never discarded and main is never re-sent; cancel still stops the rest of the chain, for the whole post or for one destination, at once in `scheduled` or `retry_wait` and after its current step in `publishing` or `verifying`. Marking it published by hand turns its open items `skipped` and keeps the main post's `published_at`.
- A cancel after the main item is live stops the chain. An item already past its public step settles first. If that item ends `unconfirmed`, the destination goes to `unconfirmed` and its later items stay `pending` until the user resolves it. Otherwise the destination ends `canceled/user_canceled`, keeps the main post's link, and its pending items become `skipped`.

### Delays

An item other than `main` may wait 1 to 1440 minutes after the part before it (`delayMinutes`, at most 1440 in one list; [ADR-0104](../adr/0104-replies-and-comments-can-wait.md)). The delay is in the snapshot, in the content hash when it is set, and in `destination_items.delay_minutes` from the first claim.

When an item is confirmed and another is left:

| Next item | Destination | `run_at` | `deadline_at` |
|---|---|---|---|
| has a delay | `retry_wait/part_waiting` | `settled_at` of the part before it + delay | `run_at` + 6 h |
| no delay, but an item between `main` and it had one | `retry_wait/chain_next` | `settled_at` of the part before it | `run_at` + 6 h |
| no delay up to here | `retry_wait/chain_next` | now | unchanged, and not checked |

- **Only items that go out count.** A `skipped` item and its delay are ignored.
- **The account stays free while a part waits,** since only `publishing` holds it. `attempt_count` starts at 0 for each part.
- **Late limit:** from the first delayed item on, the claim's late check and `deadline_at` in retry planning apply again. A retry keeps the item's `deadline_at`. Past it the item is not sent: `failed/thread_incomplete`.
- **What stops a waiting part:** a cancel, and a revoke of its standing approval or key, end it in that request (one that a [restore](#restore-quarantine-adr-0020) holds waits for its next claim instead); the end of a connected agent's connection does it in its own job ([When a connection ends](#when-a-connection-ends)). Everything the claim checks (scheduler, key, policy, channel) is checked again when the part is due.
- **The same while the part before is being sent:** the destination isn't waiting yet, so the transaction that confirms that part looks for a cancel (also one asked while it was `verifying`), a revoke and a scheduler or sponsor who is no longer a member, and then moves on from `retry_wait` to `canceled/user_canceled` or `blocked/policy_denied`. The next item is never enqueued.
- **Send again on a live destination:** when a person calls it, `scheduled_*` and the post's own schedule keep the main post's time; only `run_at` and `deadline_at` move. A person's approval covers the rest for 7 days after `published_at`, whatever the approved slot; later it is 422 `preflight_failed` with `rest_too_late`. A key's call keeps the approved slot, and the 7 days as well. The first open part goes out at the chosen time without its own delay; later parts keep theirs. `trg_dest_rest_approval` holds the 7 days in the database.
- **Reminders:** a destination published by hand can't wait, so a delay on a part its network takes fails preflight with `delay_needs_automatic`.

## Covers of live videos

YouTube takes a cover only once the video is live. The video then decides whether the destination is published, and the cover has a result of its own in `destination_covers` ([ADR-0129](../adr/0129-a-video-can-have-a-cover.md)). It never changes the destination's state, its events or its other parts.

**Start.** The broker reads the cover's file right before the public step, so a damaged one stops the post while nothing is public. The transaction that records the video as live, after a send or a check, also inserts the row with the state `waiting`. `sent_at` is the `opened_at` of the video's [send record](#send-record), so a video that is found late gets no extra time.

A cover that the network's limits no longer allow when the post is due doesn't keep the video back. The broker sends the video without it, so neither its file nor its AI label counts, and never sends the picture: its row starts as `not_set` with the reason `picture_refused`, and people are told. A new post with such a cover is still refused when it is scheduled.

**Each minute** the `video_covers` cron task looks at every open cover, not only the due ones, and does nothing while publishing is paused. Under the post's lock it first ends a cover that may no longer be set. For a due one it calls the broker's `publish.cover`, at most 4 at a time.

**One try** in the broker:

1. **Claim:** the checks before a public step (not paused, workspace open, post not deleted, channel and network app active), and the broker's own record: the video is `confirmed`, and was sent less than 24 hours ago and after the last restore. A cancel isn't checked. `try_id` keeps a second try away for 5 minutes, longer than one can take.
2. **Ask** the network whether the video is ready. While it is being processed, the next look comes after a quarter of the time since the video went live, between 1 and 30 minutes. A video that the network doesn't list counts as gone once it has been live for 15 minutes, and a long upload before that doesn't count. Asking doesn't count as a try.
3. **Begin:** the same checks again. Then `tries` goes up and `doubt` is set, before the picture leaves.
4. **Send** the picture and save the answer.

| Answer | The cover | `doubt` |
|---|---|---|
| set | `set` | cleared |
| refused for good, or the video failed, was rejected or is gone | `not_set` | kept, but it doesn't count: the network has answered |
| a refusal that may pass (busy, quota, sign-in, network app) | waits | as before the try |
| unclear, or the broker died | waits | set |

- **Waits after a sent picture:** 5, 10, 20, 40, 80 and 160 minutes, then 4 hours each, and never less than a rate limit asks for. At most 10 pictures and 24 hours.
- **This is the only public step that is tried again after an unclear answer.** It adds nothing new: the same picture replaces itself. Nothing here uploads the video again.
- **How it ends otherwise:** with `doubt`, an end is `unclear` instead of `not_set`. A person's stop and a deleted post give `stopped`.
- **What ends it at once:** closing the workspace, a revoke of the key or standing approval it was scheduled with, stricter approval rules, and a channel that moves to a brand with stricter rules, also for the covers on the other channels of its posts, each in its own transaction and for good. A scheduler who lost the right is found by the next look; once roles and members can be changed in the app, that change has to call `endLostCovers` in its own transaction, so that a right given back before the look doesn't save the cover. All this counts from the moment the video is known to be live: a workspace that was closed and reopened, or rules that were stricter for a while, before a sent video was found end nothing, as they don't stop the check for the video either.
- **A stop during a try** is kept in `ends_as`. The answer still counts, so the cover can end as `set`, and what the network says for good about the video or the picture counts more than a right that ended meanwhile.
- **After a restore** every waiting cover is `unclear`, and so is that of a video sent before the restore and found after it.
- **Marked as published by hand:** if Kronaut sent the video and never found it, the row starts as `not_set` with the reason `video_unknown`.
- **Who hears about it:** the people who hear about a failed post, once, with `cover.not_set` or `cover.unclear`, and a link to the video where it is known and can be watched. Nobody hears about `stopped`, or about a post deleted since. There is no webhook event; the post's `coverResult` has the result.

## Partial success

A post's destinations settle independently; there is no "partially published" destination state. `posts.publish_summary` is derived by `trg_publish_summary` whenever a destination is inserted, deleted or changes state, or an approval request opens or closes. App writes to it are ignored. Over the non-canceled destinations, the first match wins:

| Condition | Summary |
|---|---|
| none left, at least one canceled | `canceled` |
| all `draft` (or no destinations) | `in_review` if an approval request is open, else `draft` |
| all `draft`/`scheduled` | `scheduled` |
| any `publishing`/`retry_wait`/`verifying` | `in_progress` |
| any `blocked`/`awaiting_manual`/`unconfirmed` | `needs_action` |
| any `draft`/`scheduled` beside settled ones | `in_progress` |
| all `published` | `completed_all` |
| all `failed` | `completed_failed` |
| otherwise | `completed_partial` |

The trigger locks the post row before counting, so concurrent finalizes cannot leave a stale summary; writers lock the post before the destination. `settle_seq` increments each time the summary enters a `completed_*` value from any other, and each increment emits one `post.completed` with `{published, failed, incomplete, canceled}` counts; `incomplete` is the subset of `failed` with reason `thread_incomplete`.

## Audit

The worker writes one `audit_events` row for each transition it makes into `published`, `failed`, `blocked`, `unconfirmed`, `awaiting_manual` or `canceled`: `actor_kind = 'system'`, `surface = 'worker'`, `action = 'destination.<state>'`, `correlation_id` = the attempt id (a fresh one for a claim-time block). A claim that sends a destination back to `draft` writes `destination.approval_voided` with the reason as `error_code`, and no webhook event. That row, and a `destination.blocked` for a lost standing approval, names the approval that no longer covers the destination: `approval_request_id`, or `standing_approval_id` in `args_summary`; `approval_source` is `exempt` when there was none (a missing consent). `retry_wait`, `verifying` and the claim itself are not audited. Nor is a draft the worker makes (the next post of a series, an evergreen copy, a feed item), which keeps who it was made for, or what the worker only refreshes from a network or a link shortener: metrics, click counts, and a channel's name, handle, profile link and limits. Nor is routine upkeep: renewing a channel's or an agent's tokens and warning that a sign-in expires soon, making short links, converting or rejecting an upload, noting which feed items were handled, and deleting data whose keeping time has passed. A channel's data is the exception to that last one: the purge a network's rules ask for writes `channel.data_purged` (ADR-0060), and deleting a disconnected channel's credentials after 30 days writes `channel.credentials_deleted`.

## Webhook events (ADR-0031)

Events are written in the transaction that makes the change. Each event writes one `webhook_events` row, plus one `webhook_deliveries` row for each enabled endpoint of the workspace whose `events` include its type. The delivery worker, the endpoint API and `webhook.test` follow ADR-0069 (see [Webhook delivery](#webhook-delivery-adr-0069)).

- **`payload`** is the whole envelope, `{id, type, created_at, api_version, workspace_id, data}`, so a resend is byte-identical and reuses the id:
  - `id` is the row id; `created_at` is `occurred_at`;
  - `api_version` is the dated constant in `packages/contract`.
- **`data`** carries ids, states and codes only, never post content, credentials or secrets. A provider string over its cap (`remote_id` 512, `remote_url` 2048, `code` 128 characters) is written as `null`, so one oversized value can't push the payload past its 16 KiB CHECK and roll back the transaction it rides in.
- **`dedupe_key`** is unique per change; a repeat insert is a no-op (`ON CONFLICT DO NOTHING`).

| Event | Written when | `data` | `sequence` | `dedupe_key` |
|---|---|---|---|---|
| `destination.published` / `failed` / `unconfirmed` / `blocked` / `awaiting_manual` | a worker transition into that state (with its audit row); `blocked` also when a revoke, a move or the end of a connection stops a live post under a standing approval, with `attempt_id` null | `destination_id`, `post_id`, `post_version`, `social_account_id`, `provider`, `state`, `reason`, `remote_id`, `remote_url`, `attempt_id`; `failed_item_position` (integer) on `failed/thread_incomplete` | destination version after the transition | `destination.<id>.<version>` |
| `post.completed` | `posts.settle_seq` advanced: checked after every worker transition and in every post route that changes destinations | `post_id`, `summary`, `published`, `failed`, `incomplete`, `canceled` counts | `settle_seq` | `post.completed.<postId>.<settle_seq>` |
| `channel.needs_reauth` | `flagAccount` flips the account to `needs_reauth` | `social_account_id`, `provider`, `reason` | — | `channel.needs_reauth.<accountId>.<status_changed_at>` |
| `channel.expiring` | the credential refresh cron opens an `auth_expiring` incident (see Token refresh) | `social_account_id`, `provider`, `expires_at` (RFC 3339 UTC) | — | `channel.expiring.<accountId>.<incident id>` |
| `channel.reconnected` | the OAuth connect callback (ADR-0053) sets a `needs_reauth` account back to `active` | `social_account_id`, `provider` | — | `channel.reconnected.<accountId>.<status_changed_at>` |
| `provider_app.misconfigured` | `flagApp` flips the app to `misconfigured`; written in the workspace whose job flipped it (an instance app is shared, so each workspace that hits it sees the event). A workspace's own app (ADR-0067) is flagged the same way but opens no `provider_app_incidents` row, so it shows in that workspace's settings and not on the instance status page; its dedupe key ends with the flip time instead | `provider_app_id`, `provider`, `code` | — | `provider_app.misconfigured.<appId>.<incident id>`, or `.<updated_at>` for a workspace app |
| `post.approval_requested` | `posts.request_approval` opens a request | `post_id`, `approval_request_id` (public ids) | — | `post.approval_requested.<requestId>` |
| `post.approved` / `post.rejected` | `approvals.decide` closes the request as `approved` (enough qualifying approvals) or `rejected` (`reject` or `request_changes`) | `post_id`, `approval_request_id` (public ids) | — | `post.approved.<requestId>` / `post.rejected.<requestId>` |

**In-app notifications** are written in the same transaction as the event, with its `dedupe_key` (`ON CONFLICT DO NOTHING` per user): `destination.failed` / `unconfirmed` / `awaiting_manual` go to the post's creator (while still a member) and every `owner`/`admin` with `resource_scope = 'workspace'`; `channel.needs_reauth` and `channel.expiring` go to those owners and admins only, with `incident_id` set. `post.approval_requested` goes to every member with `can_approve`, leaving out the requesting user, or the key's sponsor when an API key asked, unless the effective policy allows self-approval; `post.approved` and `post.rejected` go to the requesting user only (nobody when an API key asked). Their payload names the request's first channel, so the scope filter on list and email applies to it. A `blocked` destination notifies the same people as `failed` (`destination.blocked`) once its main post is live, because the rest of the post stopped; whoever gets `standing_approval.voided` for that stop (email group `approvals`) isn't told twice. The same people hear about the [cover of a live video](#covers-of-live-videos) with `cover.not_set` or `cover.unclear` (email group `failures`). Any other `blocked`, `published` and a cancel don't notify, and grants never receive notifications.

**Notification email** (only when SMTP is configured): every minute, unless publishing is paused, the job pages through `sweep_workspaces` and, inside each workspace's tenant, selects notifications from the last day with `emailed_at IS NULL`, oldest first, at most 100 per run across all workspaces and 25 per workspace. A dedicated cross-tenant sweep would need an ADR-0056 update. Each row is claimed by setting `emailed_at` and committing before the send, so delivery is **at most once**: a crash between the claim and the send loses that email and never duplicates it. A transient SMTP failure clears `emailed_at` and sets `email_retry_at` with exponential backoff (1, 2, 4 … minutes, capped at 60), so a later run retries until the row is a day old; after 8 attempts the row stays claimed. A permanent rejection keeps it set. A recipient who left the workspace or was erased is skipped and the row stays claimed. So is a row whose kind belongs to an email group the recipient muted in that workspace (`memberships.email_muted`: `failures`, `approvals` or `channels`); it still shows in-app, and kinds outside the three groups are always emailed.

The approval events are written in the transaction that opens or decides the request. A withdrawn or voided request writes no event: `post.approval_voided` is allowed by `ck_webhook_endpoints_events` but missing from ADR-0031's frozen list, so it stays unwritten until that is settled.

## Webhook delivery (ADR-0069)

- **Endpoints:** `GET|POST /v1/workspaces/:workspaceId/webhooks`, `PATCH|DELETE …/webhooks/:webhookId`, `POST …/:webhookId/change-url`, `POST …/:webhookId/rotate-secret`, `POST …/:webhookId/test` and `GET …/:webhookId/deliveries` (cursor-paged, newest first; no URL, payload or secret). Session only, `webhooks:manage` (owner, admin), never an API key. At most 20 per workspace. An endpoint subscribes to one or more of the 13 events above; `webhook.test` and `post.approval_voided` aren't subscribable.
  - The URL is `https` on port 443 with a host name and no credentials, at most 2048 characters; anything else is 422 `url_invalid`.
  - Create, change-url and rotate return the signing secret (`whsec_` + 32 random bytes, base64) once and run without an idempotency key, so the secret never sits in `idempotency_keys`. It is sealed with AAD `endpoint id | workspace id | webhook_endpoint`.
  - The broker makes, seals and stores the secret (`webhook.create`, `.change_url`, `.rotate`, `.remove`); while it is down these four routes answer 503.
  - A changed URL gets a new secret and ends the old and the previous one at once, without an overlap, so nothing sent to the new URL is signed with a secret the old one knows. Waiting deliveries go to the new URL, and the failure count starts at zero. Update refuses a changed `url` with 422 `url_needs_change_url`; the URL the endpoint already has is 422 `url_unchanged` on change-url.
  - Update keeps its idempotency key, so its response leaves out the URL, which can carry a token; only create, change-url, rotate and the list return it.
  - Rotation keeps the replaced secret as `previous_secret` for 24 h; deliveries in that window carry two signatures. Rotating again ends that one at once (ADR-0069), and the app says so before every rotation.
  - `webhook.test` writes one event with empty `data` and one delivery for that endpoint only, at most 10 per endpoint per hour; 409 `endpoint_disabled` on a disabled endpoint, 409 `endpoint_paused` on one in a restore pause.
  - **Restore pause ([ADR-0115](../adr/0115-webhooks-wait-after-a-restore.md)):** a restore sets `paused_at` on every endpoint, disabled ones included. Events still write the deliveries of an enabled endpoint, which wait until `POST …/:webhookId/confirm` (an owner, or an admin with the whole workspace, with recent authentication) lifts it and starts the failure count anew. Changing it or its URL, rotating, disabling or enabling the endpoint doesn't lift it; disabling ends what waits, as always. A send already under way when the pause begins can still arrive once, which is one more reason to stop the app before `restore-complete`. An event older than 30 days is gone by then (see Retention).
- **Sender:** the `webhook_delivery` cron task runs every minute, takes up to 200 rows from `sweep_due_webhook_deliveries` and sends 8 at a time. It sends nothing while publishing is paused, nothing of an endpoint in a restore pause, and claims nothing while the broker doesn't answer. The oldest due go first, so when more than one run's worth waited, new events of other endpoints follow a few minutes later.
  - **Claim:** in the workspace, `FOR UPDATE SKIP LOCKED`; `delivering`, `attempt_count + 1`, `next_attempt_at = now() + 2 min` (the lease), committed before the send. A `delivering` row past its lease is due again, so a crash mid-send retries once the lease ends; a row that already used its 8 attempts ends `dead/interrupted`. A disabled endpoint's delivery ends `dead/endpoint_disabled`.
  - **Send:** the app calls `webhook.deliver` with the delivery and the attempt number. The broker reads URL, payload and secret, signs and sends, but only while that attempt holds its lease and the endpoint is on and not in a restore pause; otherwise it sends nothing and the app gives the attempt back. When the broker never got the call, refused it or couldn't read the delivery, nothing was sent either: the app gives the attempt back too, and ends the run. A lost answer counts as a failed attempt with the error `internal`, which isn't held against the endpoint, so an event can arrive twice with the same id.
  - **Request:** `POST` of the stored payload text with `content-type: application/json`, `webhook-id` (event id), `webhook-timestamp` (Unix seconds) and `webhook-signature` (`v1,` + base64 HMAC-SHA256 of `id.timestamp.body` keyed with the decoded secret). Through egress: no redirects, 15 s, 1 MiB cap, every resolved address public.
  - **Finish,** fenced by `state = 'delivering'` and the claimed attempt count: a 2xx is `delivered`; otherwise `last_http_status` and `last_error` (`http_status` or the egress code, never a message or the body) and `retry_wait` after 1 min, 5 min, 30 min, 2 h, 5 h, 10 h, 10 h, then `dead` after the 8th attempt.
  - **Endpoint health:** a success resets `consecutive_failures` and `failing_since`; a failure counts up and sets `failing_since` once. A failure while `failing_since` is over 5 days old disables the endpoint (`disabled_reason = 'failing'`, audit `webhook_endpoint.auto_disabled`). Enabling it again clears both.
- **Retention:** `webhook_retention` deletes events older than 30 days each day, per workspace through `sweep_workspaces`, and their deliveries with them. Then it asks the broker (`workspace.tidy`) to empty previous secrets whose 24 h are over, to delete expired `channel_connects`, old short links and prepared re-sends that no longer count, and to clean up the [send records](#send-record) of posts that are gone.

## Rate limits (ADR-0022)

- One `UPDATE rate_buckets … RETURNING` does the refill and the take.
- Keys:
  - provider account id (Pinterest: `org_write` 100 per minute per user and app; X: `POST /2/tweets` 100 per 15 min per user)
  - `app:<provider>` (the YouTube `videos.insert` bucket of 100/day per Cloud project is shared by the whole install; X allows 10,000 posts per 24 h per app)
  - `instance:<host>` (Mastodon)
- No token → set `run_at = now()+wait` and exit. A worker never sleeps holding a job.

## Delivery modes (ADR-0034)

`reminder` destinations reach `awaiting_manual` at `run_at`: a notification goes out with the copy and media ready, and the user marks the post as done.

## Restore quarantine (ADR-0020)

- After a restore (`restore_epoch` bump), or when the DB and config `instance_id` differ, publishing pauses. A different id counts as a restore ([ADR-0116](../adr/0116-a-copy-under-a-new-id-is-a-restore.md)): it also ends and pauses what a restore does, once per change of id, and replaces the reason of an operator's pause, since a copy may have been made during one. A release under a new id that isn't marked yet marks it and releases nothing.
- Every sweep that leads to an external side effect (due, lease reaper, verifier, token refresh, webhooks, media GC, covers of live videos) returns nothing while paused.
- A restore ends every cover that waits as `unclear` ([Covers of live videos](#covers-of-live-videos)).
- `sweep_quarantine_destinations` lists past-due `scheduled` and `retry_wait` rows → `blocked/restore_quarantine`. The backup can't say whether they went out later, so each may be live: a person sends it again with the duplicate acknowledgement, or cancels it. A grant can do neither.
- `publishing` and `verifying` rows are left as they are while publishing is paused. The backup knows only what had been sent when it was made; the original server may have gone on. So `instance_release` marks every destination in flight, every past-due one, every one the sweep has blocked, and every one due within a day that `tz_recompute` hasn't checked yet against new zone rules (see [Time](#time)) with `restore_held`, and nothing more of a marked one goes out without a person. It does so after a restore and whenever it adopts a new `instance_id`. The release of an operator's own pause under the same id marks nothing.

  | What the worker finds on a marked destination | Outcome |
  |---|---|
  | a claim is due (past due at the release, the next part of a chain, a retry after `absent`) | `blocked/restore_quarantine`, nothing is sent; also when a cancel was asked for, since that request may come from the backup |
  | an expired lease whose part isn't sent, whatever its attempts or a requested cancel | `blocked/restore_quarantine` |
  | an expired lease whose part may be live | `verifying`, as always |
  | its standing approval, key or connection is ended first | it stays until the claim, then the first row |
  | the verifier finds the only or last part live | `published`, the mark goes |
  | the verifier finds another part live | `retry_wait`, then the first row. When the next part has a delay: `canceled` if a cancel was asked before, `blocked/policy_denied` with the mark kept if its cover or scheduler is gone |
  | the verifier can prove that nothing went out | `retry_wait`, then the first row; `failed` past the late limit or when no attempt is left |
  | the verifier can't tell | `unconfirmed`, as always |
  | the network refused it for good | `failed`; sending it again still needs the duplicate acknowledgement |

  **How the mark goes:** a person sends the destination again with the acknowledgement or cancels it, or it turns out to be `published`. Until then it can't be unscheduled, moved or returned to draft (`409 destination_live`), because nothing would warn of a duplicate afterwards. A grant can't cancel a marked one or ask it to stop. The same holds while publishing is still paused after a restore, before the mark is set: `restore_in_doubt()` answers for both. `trg_dest_restore_held` refuses a grant every way out and anyone clearing the mark alone, and only a release sets it.
- A restore also takes back every confirmation to send a part again (`resend_send_id`), so a person confirms once more. One given after the restore outlives the release, unless its post is held then.
- A restore also pauses every API key, connected agent, standing approval and webhook endpoint until a person confirms each one ([ADR-0111](../adr/0111-agents-wait-after-a-restore.md), [ADR-0115](../adr/0115-webhooks-wait-after-a-restore.md)). A post that comes due before that isn't sent: under a paused standing approval it goes back to draft, or to `blocked/policy_denied` when its main post is already live and a reply or first comment was waiting; one a paused agent scheduled after a person's approval is also `blocked/policy_denied`. A series or evergreen post that belongs to a paused agent waits, stays active and goes on after the confirmation. So people confirm first and the operator releases after.
- Only the operator CLI releases the instance (`instance_release`). Each held destination is then resolved in the needs-action inbox; a bulk release with a preview is not built yet.

## Cron jobs

| Job | Interval |
|---|---|
| due sweep (first `sweep_quarantine_destinations` → `blocked/restore_quarantine`, logged at error; then `sweep_due_destinations`, re-enqueued with `job_key_mode='preserve_run_at'`, so it never pulls a busy-account retry forward; one that a restore holds is blocked instead) | 1 min |
| lease reaper | 1 min |
| refresh sweep | 5 min |
| tz recompute after a tzdata update (`tz_recompute`, see [Time](#time)) | 1 h, and at every worker start |
| series advance (`series_advance`, see [Recurring posts](#recurring-posts)) | 5 min |
| evergreen fill (`evergreen_fill`, see [Evergreen posts](#evergreen-posts)) | 1 h |
| RSS check (`rss_poll`, see [RSS autopost](#rss-autopost)) | 15 min |
| reconciliation: re-adds a missing `verify:<id>` job for every `verifying` row (no lower time bound); the verify job itself promotes outcomes a fenced-out finalize recorded (see [Verifier](#verifier)) | 10 min |
| async poll (IG/Threads containers, LinkedIn `PUBLISH_REQUESTED`, TikTok status) | per the manifest |
| analytics pull (`analytics_pull`, see [Analytics](#analytics)) | 15 min |
| covers of live videos (`video_covers`, see [Covers of live videos](#covers-of-live-videos)) | 1 min |
| short link clicks (`short_link_clicks`, see [Short links](#short-links)) | 15 min |
| account capabilities refresh (`account_capabilities_refresh`: Mastodon `/api/v2/instance`, once per host, for accounts whose limits are over 24 h old; a failing server keeps the old values) | daily |
| media GC | hourly |
| tenant-table retention purge (`notification_retention`, `attempt_retention`, `credential_retention`: per workspace via `sweep_workspaces`; `credential_retention` also runs the per-provider `dataRetention` purge, ADR-0060) | daily |
| erasing deleted posts (`post_retention`, see [Operations](11-operations.md)) | daily |
| ended connections (`oauth_grant_sweep`): revokes `oauth` grants whose refresh family ran out and repeats cover left behind (see [When a connection ends](#when-a-connection-ends)) | daily |
| instance retention (`instance_retention`: `purge_instance_retention` on the global tables and `oauth_codes` in batches of 10,000, up to 100 batches a run) | daily |
| audit partition maintenance (ADR-0045) | daily |
| API version sunset alarm (`api_version_sunset`, see [Operations](11-operations.md)) | daily |
| backups | nightly |

Every run is recorded in `cron_runs`, and `worker_heartbeats` feed `/readyz`.

## When a connection ends

A connected agent's standing approvals end with its connection ([ADR-0101](../adr/0101-standing-approval-for-a-sign-in-agent.md)). Ending comes first: the transaction that revokes the grant and its tokens also queues one `connection_ended` job, and only that job touches posts. It tells the granter and the sponsor of each live standing approval, then takes the cover from every `scheduled` destination and from the open parts of a live one, in two transactions, so a failure in one never undoes or skips the other. It is tried up to 10 times.

| Event | Connection | Notice that the agent ended | Posts scheduled under it |
|---|---|---|---|
| a person disconnects it | revoked, by that person | none: a person decided it | the job, audited as that person, with the worker as the surface |
| the app gives up its refresh token (`client_revoked`) | revoked | once per live standing approval | the job, audited as the worker |
| a refresh token or a sign-in code is used twice (`refresh_reused`, `code_reused`) | revoked | once per live standing approval | the job, audited as the worker |
| the same person allows the same client again (`replaced`) | revoked; the new one starts with none | once per live standing approval | the job, audited as the worker |
| its refresh family runs out | counts as ended from that moment: no grant, no schedule, no move; the daily sweep revokes it (`family_expired`) | once per live standing approval, after the sweep | refused at the claim until the sweep, then the job |
| the job fails | stays ended | sent once, by its dedupe key | the claim refuses them; the job is retried |
| the job runs twice | unchanged | not repeated | nothing left to take |
| the job gives up, or a post was scheduled while the connection ended | stays ended | sent once | the claim refuses them, waiting parts included; the daily sweep queues the job again under its own key |

A destination that loses its cover goes to `draft/approval_voided`, or to `blocked/policy_denied` once its main item is live (ADR-0085), and the granter and the sponsor are told of each. For the second, the post's creator, owners and admins are told too.

## Time

- Store wall time + IANA tz + derived UTC + `tzdb_version`.
- DST gap → move forward; overlap → earlier offset (`tz_resolution` recorded).
- **tzdata updates**: the wall time is the truth, the UTC instant is derived.
  - The hourly `tz_recompute` cron task walks `sweep_workspaces`. Inside `withTenant()` it re-resolves every `scheduled` destination that isn't live yet and whose `tzdb_version` differs from the running process's `process.versions.tz`. It leaves one alone that a restore holds or will hold (see [Restore quarantine](#restore-quarantine-adr-0020)), because a new time would let it go out again. It also runs once at every worker start. While a restore is on hold, a time that would move and lies within a day becomes due at once, so the sweep blocks it (`blocked/restore_quarantine`): zone rules move a time by a day at most, so it may have gone out at the other time.
  - It applies the same gap and overlap rules, and moves `scheduled_at`, `run_at` and `deadline_at` by the same delta. It then stamps `tz_resolution` and the new `tzdb_version`, and re-enqueues the publish job at the new instant. Each time it moves writes `destination.time_recomputed` with the system as the actor and the old instant, the new one and the `tzdb_version` in `args_summary`; a time that stays the same writes no row.
  - Rows that are already sending or verifying are never touched. The approval stays valid, because it binds the wall time and zone (ADR-0011).
- The UI always shows the resolved instant and zone.
- Recurring = RRULE + tz, expanded from **local wall time** (never +7×24 h); only the next occurrence is materialised.

## Queue slots

A channel's queue is a weekly timetable: weekday + local wall time in one IANA zone per channel (`queue_slots`). A new channel has no slots. Owners and admins edit it (`settings:write`, session only); anyone who may schedule can add to it.

- **Add to queue** is a third mode of `POST …/posts/:postId/schedule` (`mode: 'queue'`), so approvals, preflight and freezing are unchanged.
  - Each draft destination gets the next free slot of **its own** channel, so one post can land at different times on different channels. The post is stored with `schedule_mode = 'local_per_destination'`; `schedule_local`/`schedule_tz` hold the earliest destination's time.
  - Destinations of the same post on the same channel share that channel's slot.
  - **Free** means no other destination of that channel is `scheduled`, `publishing`, `retry_wait`, `verifying`, `published`, `unconfirmed` or `awaiting_manual` at exactly that instant, and no draft evergreen copy is waiting for it (see [Evergreen posts](#evergreen-posts)). A post scheduled by hand at a slot's time takes the slot.
  - Slot times are expanded from local wall time for the next 8 weeks, with the same DST rules as any schedule (gap → forward, overlap → earlier offset). A slot less than 5 minutes ahead is skipped.
  - Concurrent "add to queue" calls on one channel are serialised with a transaction-scoped advisory lock per channel, taken in channel-id order after the destination locks.
  - No slots → `422 queue_empty`; none free in 8 weeks → `422 queue_full`. Both name the channel.
- **Gaps stay.** Deleting, cancelling or rescheduling a queued post never moves the others; the next "add to queue" fills the gap. A queued destination is an ordinary scheduled destination afterwards (reschedule, `tz_recompute` and approval binding apply as usual).
- **API:** `GET /v1/workspaces/:id/channels/:channelId/queue` returns the zone, the slots and the next 3 free instants (`channels:read`); `PUT` replaces the timetable as a whole (`settings:write`) and writes the audit event `channel.queue_updated`.

## Recurring posts

A series repeats a post on a rule in local wall time. Each occurrence is an ordinary post (`origin = 'recurrence'`, `series_id` set) that goes through preflight, approval and publishing like any other; only the next occurrence exists at any time.

- **Rule:** a preset subset of RRULE, stored as text with its start (`dtstart_local` + `timezone`):
  - `FREQ=DAILY`, `FREQ=WEEKLY;BYDAY=…` or `FREQ=MONTHLY;BYMONTHDAY=n`, each with an optional `INTERVAL` and at most one of `COUNT` and `UNTIL`.
  - It is expanded with Temporal from local wall time: never by adding 24 h or 7×24 h. A gap moves forward and an overlap takes the earlier offset, as for any schedule. A month without day `n` is skipped (RFC 5545).
  - The UI offers presets only: daily, weekly on chosen days, monthly on a day, every N, ending never, on a date or after N times. The API takes the same subset.
- **Start:** a series is created by scheduling a post at a fixed time with `repeat` (`instant` mode only), or by requesting approval for it with a schedule and `repeat`. That post is occurrence 1, and its time is the start. It writes `series.started`. An upcoming occurrence is a draft post in `instant` mode with its planned time; editing that time moves only that occurrence.
- **Manual-only channels:** scheduling with `repeat` fails with `422 preflight_failed` and `repeat_manual_only` at `destinations.<n>` when a destination's provider is manual-only ([ADR-0064](../adr/0064-manual-only-providers.md)). Scheduling or requesting approval both check it. The job never schedules or submits an occurrence that has such a destination (someone can add one to an occurrence later): it pauses the series with `advance_failed` and writes `series.paused`, and the occurrence stays a draft.
- **No-repeat channels:** a provider whose manifest sets `noRepeats` gets the same check with `repeat_blocked` at `destinations.<n>` ([ADR-0066](../adr/0066-no-repeat-providers.md)); the job pauses the same way. A destination that is both manual-only and no-repeat reports `repeat_manual_only`. X sets it.
- **Owner:** the series acts as the user or API key that created it. Every step re-runs `authorize()` for that owner. If the owner can no longer schedule or submit, the series pauses with `owner_lost`.
- **Advancing:** the `series_advance` cron task runs every 5 minutes over `sweep_workspaces` and moves each active series one step, each in a transaction of its own:
  - **The latest occurrence's time has passed**, whatever its state: clone it into the next occurrence at the next rule instant. It copies variants, items, media and destination settings, but no revisions, approvals or publish state. Edits made to an upcoming occurrence carry forward this way.
  - **The next occurrence is a draft and approval is required:** open an approval request as the owner, bound to the occurrence's time.
  - **No approval is needed, or the request was approved:** schedule it at that time as the owner.
  - **A request is open:** wait. A draft whose time passes without approval stays a draft (missed), and the next occurrence follows.
  - **The newest request was rejected, withdrawn or voided:** leave the draft for a person to follow up, even when the policy no longer asks for approval.
  - **An occurrence that may already be live** (a part of its record is `open`): the series pauses with `advance_failed`. Only a person can schedule that occurrence, which asks the duplicate question; then the series can be resumed.
  - **Ending:** the series ends after `COUNT` occurrences, past `UNTIL`, or once all its occurrences are deleted, and writes `series.ended` with the reason.
- **Stopping:** `POST …/series/:seriesId/stop` (`posts:schedule`) ends the series. Already-materialised occurrences are left as they are. Deleting or cancelling one occurrence doesn't stop the series.
- **Duplicate text:** some providers reject identical text on the same account. The composer warns when a series repeats unchanged content more often than every 7 days.

## CSV import

`POST /v1/workspaces/:id/post-imports` (`posts.import`, `posts:schedule`, idempotent, `201`) turns up to 500 rows into posts. `POST /v1/workspaces/:id/post-imports/checks` (`posts.import_check`, same action and body, not idempotent, `200`) runs the same rows and rolls them back. The calendar builds the rows from a CSV file; the API takes them as JSON. A CSV `media` column holds `https` links: the browser fetches them first through the media link import (`media.import_create`, [Media](07-media.md)) and sends the rows with the ready asset ids, so the import routes only ever see assets.

- **A row** is the content (`items`), at least one destination, and a schedule: a local time in an IANA zone (`instant`) or the next free slot of each channel's queue (`queue`).
- **Same path as the composer:** each row is a new draft (`origin = 'import'`), then frozen and scheduled through `scheduleLocked` as the requesting member or API key. When the policy asks for approval, the draft stays and `openApprovalRequest` opens a request instead (`posts:submit`), bound to the row's time for an instant row and unbound for a queue row. As in the composer, nothing queues that post after approval; it's scheduled by hand. Nothing skips freeze, approval, binding or the audit trail.
- **Order and locks:** rows run one after another in CSV order, so queue rows take slots in that order. Before row 0, the queues of every queue row's channels are locked once, in channel-id order, and then the media of all rows, in the order of their ids. So an import can't deadlock with the composer or another import; each row's own lock on the same channel or medium is then a no-op.
- **All or nothing:** everything runs in one transaction, each row in its own savepoint. A row that fails with a request error, or with a database rule mapped to one (`databaseError`), is rolled back and the next one still runs, so one `422 unprocessable` lists every problem, with paths under `body.rows.<index>`, where `destinations.<n>` counts the destinations as the row lists them; then nothing is kept. Any other database error aborts the whole import. Issue messages aren't carried per row, only codes.
- **Check:** `posts.import_check` runs the whole import inside a savepoint and rolls back to it, so no post, request, job or event remains. It answers each row's outcome (`scheduled` or `requested`), or the same `422`. A real import answers with the outcomes and the new post ids.

## Evergreen posts

Evergreen posts refill a channel's queue (see [Queue slots](#queue-slots)) with proven content, so the queue doesn't run dry.

- **Pool:** any post can be marked evergreen (`evergreen_posts`) by someone who may schedule, unless it has a video whose file was deleted after publishing (422 `preflight_failed` with `media_cleared`), because its copies couldn't be published. That person (or API key) is its owner, re-authorized on every use, as for a series. Marking and unmarking write `evergreen.marked` / `evergreen.unmarked`. Unmarking takes it out of the pool and leaves its copies alone.
- **Filling:** the hourly `evergreen_fill` cron task walks `sweep_workspaces`. For each connected channel with queue slots, it looks at the free slots more than 5 minutes and at most 24 hours ahead, so anything queued by hand always comes first. Disconnected and disabled channels are skipped, and so are channels of a manual-only provider ([ADR-0064](../adr/0064-manual-only-providers.md)) or a no-repeat provider ([ADR-0066](../adr/0066-no-repeat-providers.md)); marking a post with such a destination still works for its other channels.
  - Each free slot gets one pool post that has a destination on that channel that isn't canceled.
  - **Eligible:** within the last 30 days on that channel, the pool post wasn't scheduled or published there, and no copy of it had a slot there, even a draft copy that missed its slot. Nothing of it is still pending there either: its own destination or a copy in flight, or a copy whose slot is still ahead. Among the eligible posts, the one least recently used on that channel goes first, then the oldest.
  - **The copy:** a new draft post (`origin = 'duplicate'`) with that channel's destinations only, cloned from the pool post: variants, items, media and settings, but no revisions, approvals or publish state. It's recorded in `evergreen_runs`.
  - **Approval:** when it's needed, the task opens a request as the owner, bound to the slot. Otherwise it schedules the copy at the slot right away, as the owner.
    - While its slot is ahead, a draft copy holds the slot against "add to queue". Each fill schedules copies whose request was approved in the meantime, unless someone gave the copy a manual-only or no-repeat channel: that fails it with `preflight_failed` (see **Failures**).
    - A copy whose slot passes without approval stays a draft. Its open request is voided, and a later slot gets another post.
  - **Locking:** per-channel queue locks, as in "add to queue", so a manual queue claim and the fill never take the same slot. Each copy has a transaction of its own. A new one takes the lock and looks for the next free slot again; one whose request was approved is locked before the queue, as when a person schedules it.
- **Failures:** an owner who can no longer schedule, or a pool post that can't be copied (`preflight_failed`, `unprocessable` or `invalid_request`), is taken out of the **whole** pool with a reason, even if only one channel failed; re-marking puts it back. Other errors, conflicts included, are retried on the next run.

## RSS autopost

A feed turns each new item of an RSS or Atom feed into a post on its channels, so a blog or newsletter goes out without anyone copying links by hand.

- **Feed:** `rss_feeds` holds the URL, a name, at least one channel (`rss_feed_channels`), a mode and a template. Owners and admins manage feeds (`settings:write`, session only), at most 20 per workspace. Whoever saves a feed last is its owner, re-authorized for `posts:schedule` on every item, as for evergreen. Creating, changing, pausing, resuming and deleting a feed write `rss_feed.created`, `.updated`, `.paused`, `.resumed` and `.deleted`. Deleting a feed keeps its posts.
- **URL:** `https` only, at most 2048 characters, no credentials. A feed URL can hold a token, so it never reaches a log, a job payload, an audit event or `idempotency_keys`. Only the feed list returns it, to roles that manage feeds; the responses of create and update leave it out, because they are kept for replays.
- **Channels:** a feed's channel must be able to post text alone or text with one image (`422 channel_unsupported`). For each item, a channel takes it when its network can publish that content: with a usable image, text and the image; without one, text alone. A channel that can't take the image but can post text alone still gets the item as text, through a variant of the same post without the image. So a channel that needs media, such as Instagram, gets only the items with a usable image. Only an item no channel can take is recorded as `skipped`.
- **Mode:** `queue` gives each item the next free slot of each channel (see [Queue slots](#queue-slots)); `draft` leaves it a draft for someone to schedule. A channel in a `queue` feed must have queue slots when the feed is saved (`422 queue_empty`), and can't be of a manual-only provider (`422 channel_manual_only`, [ADR-0064](../adr/0064-manual-only-providers.md)); a `draft` feed may use one. Saving checks this whenever the channels or the mode change or the feed is resumed, and at run time a `queue` feed skips such a channel.
- **Duplicate text:** a no-repeat provider stays allowed in both modes, because each item is new content. When a feed has two or more channels of a provider that sets `warnDuplicateText`, the feed form warns that each of them gets every item with the same text; it never blocks, and the server doesn't check it ([ADR-0066](../adr/0066-no-repeat-providers.md)).
- **Template:** plain text up to 1000 characters with `{title}`, `{link}` and `{summary}`, `{title} {link}` by default. Any other brace text stays as written. The result is normalized to NFC and becomes one item, one paragraph per line, with the item's image when it has a usable one.
- **Fetching:** through `packages/egress`: any public host, port 443, 3 redirects, 5 MB, 30 s, with `If-None-Match` and `If-Modified-Since` from the last answer. `304` means nothing new; it still counts as seeing every known item. The `ETag` and `Last-Modified` of an answer are stored only once every new item in it is recorded, so a feed with items still waiting is fetched in full next time. A feed that a restore holds is always fetched in full.
- **Parsing:** RSS 2.0 and Atom 1.0. A document with a DOCTYPE is refused, so no entity can expand. Only the first 1000 items are read. Per item:
  - **Key:** `guid` or Atom `id`, else the link; stored as its SHA-256. An item without a key is skipped, and a repeated key counts once.
  - **Link:** resolved against the feed URL, `http` or `https` only.
  - **Title and summary:** `description`, Atom `summary` or `content`, as plain text: tags dropped, entities decoded, whitespace collapsed, at most 30 combining marks in a row. `{title}` is cut at 5000 characters and `{summary}` at 500, on a word boundary, with `…`. Cleaning reads each text once, so its time grows with its length, never with its square.
  - **Image:** the first of `media:content` with `medium="image"` or an image `type` (also inside `media:group`), `media:thumbnail`, an `enclosure` with an image `type`, or an Atom `link rel="enclosure"` with an image `type`. It's resolved against the feed URL and used only when it's `https`. Its alt text is `media:description` as plain text, at most 1500 characters, else none. Video and audio are ignored, and nothing outside the feed (such as the article page) is fetched.
  - An item with neither title nor link is skipped.
- **First check:** saving a new feed, or a new URL, fetches it at once: an unreachable or unreadable feed is `422 feed_unreachable` or `422 feed_invalid`. Every item found then is recorded with the outcome `seen`, so nothing old is posted.
- **After a restore ([ADR-0020](../adr/0020-restore-quarantine-and-instance-fencing.md)):** a backup can't say which items were posted after it was made; they look new. So no feed is checked while publishing is paused, and `instance_release` marks every feed `restore_held` whenever it holds posts back. A marked feed keeps what it finds as drafts, items whose image was still being fetched included. An item that waited for approval in the backup may have been posted too, so the release makes it `drafted`: its request can still be decided, but the approval no longer schedules the post. These are ordinary drafts: whoever may schedule posts decides about them. The mark goes with the first check that finds items and leaves none waiting; an empty feed doesn't count; an item still `retrying` then is no longer in the feed and becomes `failed`. After that the feed works by its mode again. A site that serves an old copy of its feed at that check can still bring back a posted item later, and so can one that lists an older item again which was no longer in the feed at that check. Every release starts the 24 hours of a failing feed anew, because nothing was checked during the pause.
- **Checks:** the `rss_poll` cron task walks `sweep_workspaces` every 15 min and queues one `rss` job per active feed whose last check is at least 10 min old (job key per feed). Queue `rss` runs one job at a time across the instance.
  - In `queue` mode a check first revisits the feed's `requested` items, oldest first, each in a transaction of its own that reads the feed, the item and its post again. When a post's newest request is approved, the post is scheduled at each channel's next free slot through `resumeTurn`, and the item becomes `scheduled`; a manual-only channel someone added meanwhile fails the item with `preflight_failed`. A rejected, voided or withdrawn request makes it `drafted`. Every item changed this way counts toward the 5 per check.
  - New items are those not in `rss_items`, plus those still `retrying`. They're taken oldest first, at most 5 per check minus the revisited ones; the rest wait for the next one. Items are ordered by date only when every new item has one, else in reverse feed order, since feeds list the newest first.
  - **Image first:** a new item with an image starts a link import of it as the owner, with the same rules and quota as `media.import_create` ([Media](07-media.md)), and is recorded as `fetching_media` with that import. While it waits, `rss_items` keeps the rendered, NFC-normalized text and the alt text, so the post doesn't need the feed again; both are cleared once the item is settled. The check then queues the feed's job again 2 min later, with the same job key; the running job's own row doesn't block that, and an earlier queued run is kept. Each check settles its `fetching_media` items before new ones. Only those that settle in that check (posted, skipped or failed) count toward the 5, so a slow import doesn't hold back newer items. When the import is `done` with a `ready` asset, the post gets the image. When it `failed`, the asset was rejected, the import couldn't start (quota included), or it's still running 1 h after it started, the post goes out without the image, on the channels that can take text alone.
  - Each item becomes a draft (`origin = 'rss'`) created as the owner. In `queue` mode it's then scheduled or sent for approval through `takeTurn` in `posts/owner/turn.ts` with each channel's next free slot. A queue post's slots differ per channel, so its request binds no time, as in the CSV import. `queue_empty` or `queue_full` leaves it a draft.
  - `rss_items` records the outcome (`seen`, `fetching_media`, `scheduled`, `requested`, `drafted`, `skipped`, `retrying` or `failed` with its error code) and the post. A content error (`preflight_failed`, `unprocessable`, `invalid_request`) fails only that item.
  - Any other error makes the item `retrying` and counts it in `attempts`; it's tried again on the next check. A `fetching_media` item that fails this way while settling stays `fetching_media` with its text, alt text and import, so no new import starts. The 3rd failed attempt makes it `failed` with `item_failed`, so it stops taking a place in the 5.
  - Every check updates each item's `last_seen_at`. GC removes items last seen more than 30 days before the feed's own last check, so a paused feed keeps its items. A check that fails or finds an empty feed counts as seeing them all, because it doesn't show which are gone.
- **Failures:** an owner who can no longer schedule pauses the feed (`owner_lost`). A fetch or parse error is kept as the last error, and a feed that has failed for 24 hours in a row is paused (`fetch_failing`). Resuming is a normal check, so items from the pause are posted, at most 5 at a time.

## Short links

Links in a scheduled post are shortened per channel through the workspace's shortener, with UTM tags, and swapped in when the post is sent ([ADR-0058](../adr/0058-short-links-swapped-in-at-the-first-claim.md)).

- **Shortener:** one per workspace, Dub or Kutt (`link_shorteners`). Dub is always `https://api.dub.co`. Kutt needs its base URL (`https`): the hosted `https://kutt.to` or a self-hosted instance; nothing defaults to the old `kutt.it`. Also an optional custom domain, and the API key, sealed through the keyring and never returned. Owners and admins connect, change and remove it (`settings:write`, session only), written to the audit trail as `link_shortener.connected`, `.updated` and `.removed`. Saving goes through the broker, which checks the key (`shortener.check`), then, once the person's rights are read again, seals and stores it (`shortener.save`); the stored key is used only for the unchanged provider and base URL. The check is one read-only call (Dub `GET /links?pageSize=1`, Kutt `GET /api/v2/users`; see [Shortener facts](../reference/shortener-facts.md)): a refused key is `422 shortener_unauthorized`, an unreachable host `422 shortener_unreachable`. A saved key belongs to its base URL: changing the base URL needs the key in the same request, otherwise it is `422 api_key_required` and no call is made.
- **Per channel:** `social_accounts.shorten_links`, on by default, turned off on the channel's page (`settings:write`). Freezing writes `shorten: true` into the destination snapshot when the channel has it on and the workspace has a shortener; the key is left out otherwise.
- **Links:** every `http` or `https` link that the compose link rule (`LINK` in `packages/compose`) finds in the text of the items the destination sends. The target gets `utm_source=<provider id>`, `utm_medium=social` and `utm_campaign=kronaut`, unless the link already has a `utm_` parameter.
- **Mapping:** `short_links`, one row per `(destination, SHA-256 of the long link)`: target, short URL, shortener link id, state (`pending`, `ready`, `failed` with the error kind) and attempts.
- **Creation:** freezing a destination with `shorten` enqueues a `short_links` job (payload: workspace and destination ids; job key per destination). Freezing for an approval request enqueues it too, so links can exist before the approval. The job reads the destination's `frozen_post_version`, or before scheduling the newest `revision_destinations` row for its channel and post type, and creates the missing links one by one. On Dub each link gets an `externalId` derived from the destination id and the long link's hash; a `409` reads the link back with `GET /links/info?externalId=ext_<id>` and accepts it only when its URL is the target. Kutt has no idempotency key, so a create that may have reached it before a crash can leave one unused extra link. Network failures, `429` and `5xx` are retried 3 times in all; anything else fails that link. Each run has 30 s for all its links and starts with those tried least; links left over wait for the job's next try or for the publish job. Queue `short-links` runs one job at a time across the instance. The job asks the credential broker with `links.ensure`, which finds the links itself and answers only how many are left; with the broker down the job runs again, 8 times over about half an hour, and after that the publish job makes the links.
- **Rows:** `short_links` also keeps the long link as written (`long_url`), which the swap and the post page use.
- **Kutt base URL:** stored without `/api/v2`, which the adapter adds, and without a trailing dot in the host; `kutt.it` is refused with `422 base_url_invalid`.
- **Swap:** when a run finds a part whose text isn't stored yet, on a destination whose snapshot has `shorten: true`, the broker first makes the missing links, outside any transaction and for at most 10 s. Then it renders the part: each long link with a `ready` row becomes its short URL. A part whose swapped text would break the post type's text limits (the validation preflight runs, compared with the long text) keeps its long links. The result is stored in the send record, and retries reuse it. Scheduling anew, send again included, freezes and renders anew.
- **Fallback:** a link without a `ready` row, including one still `pending` at the first claim, is published as written, without UTM tags. Shortening never fails or blocks a post.
- **Clicks:** each row also keeps the shortener's own total (`clicks`), when it was read (`clicks_read_at`) and when to read it next (`clicks_due_at`). There is no history, and a total not read yet is NULL, never 0.
  - **When:** the `short_link_clicks` cron task (every 15 min) walks `sweep_workspaces` and asks the credential broker with `links.clicks`, which reads the due `ready` links of live destinations, also while a part waits, longest waiting first: at most 30 links and 30 s per workspace a run. A link is read hourly until its post has been out for 24 hours, every 6 hours until 7 days, then daily until 90 days after it went live.
  - **Calls:** Dub `GET /links/info?linkId=` (`clicks`), which every plan has, unlike `GET /analytics`; Kutt `GET /api/v2/links/{id}/stats` (`visit_count`). An answer for another link id or without a whole count is `invalid_response`.
  - **Failures:** the last total stays, and a failure moves back only its own link: 6 h after `rate_limited`, `unavailable` or `timed_out`, 24 h otherwise. The other links keep their place, so the next run starts with them.
  - **Stopping a run early:** `rate_limited` ends the workspace's run. An `unauthorized` answer can be about one link, so the run then checks the key once, as a save does. A refused key ends the run and moves nothing back, a check without a clear answer ends it too, and an accepted key lets it go on. A key that can't be opened makes no request. When the 30 s run out, the remaining links stay due. With the broker down, every link stays due.
  - After a workspace changes to another shortener, links made on the old one keep their last total: the new one doesn't know their ids, so each is only postponed again.
- **GC:** rows go 90 days after their destination reaches a final state (`published`, `failed`, `canceled`), deleted by the broker (`workspace.tidy`) in the daily `webhook_retention` task, whose summary counts them, or earlier with an erased post; the links on the shortener stay.
- **API:**
  - `GET|POST|PATCH|DELETE /v1/workspaces/:id/link-shortener` (`settings:write`, session only): read (`{shortener: … | null}`), connect (`201`; `409 conflict` when one exists), change the base URL, domain or key (`404` when none; `409 conflict` when it changed during the key check), remove (`204`). The response carries `provider`, `baseUrl`, `domain`, `hasKey`, `createdAt` and `updatedAt`, never the key.
  - `PUT /v1/workspaces/:id/channels/:channelId/shorten-links {shortenLinks}` (`settings:write`, session only), audited as `channel.shorten_links_updated`; the channel list shows `shortenLinks`.
  - `GET /v1/workspaces/:id/posts/:postId/short-links` (`posts:read`): per destination, whether its frozen revision is shortened, and each link's `longUrl`, `shortUrl`, `state` and `error` kind.
  - `GET /v1/workspaces/:id/posts/:postId/short-links/clicks` (`analytics:read`, so clients don't see it): each ready link of a live destination, with its `longUrl`, `shortUrl`, `clicks` and `readAt`, both null before the first read.

## Analytics

Kronaut keeps the counts each network reports for what it published, and a daily follower count per channel (weekly for X, ADR-0068). Charts stay honest (ADR-0037): a value is stored only when it changes, and a value the network didn't give is NULL, never 0.

- **Providers:** Mastodon, Bluesky, Facebook, Instagram, Threads, YouTube, Discord (webhook and bot), Pinterest and X. LinkedIn has no self-serve member post statistics, so it has none.
  - **Insight scopes:** connecting Instagram, Threads or a Facebook Page also requests `instagram_business_manage_insights`, `threads_manage_insights` or `read_insights`. The scopes a person granted are kept with the credential (as for comments; Threads' code exchange doesn't return them, so connect reads them from `debug_token`, and a failed read counts as not granted); a channel without its insight scope reads only what needs no extra scope and the channel page says reconnecting adds insights. Self-hosters add the permission to their own Meta app; Standard Access covers accounts with a role on the app.
  - **Instagram:** `like_count` and `comments_count` from the media object (no extra scope); with the insight scope also `views`, `reach`, `saved` → `bookmarks`, `shares` and `reposts` from `/{media-id}/insights`, asked per post type, which the server passes with each remote id because Instagram Login can't read `media_product_type` (a story gets `views`, `reach`, `shares` and `reposts`, no `saved`). A story's insights last 24 h, so its pulls stop after the last step inside that window (the manifest post type's `analytics.windowHours`, more than 1 h); a pull row whose step is already past the window, after downtime for example, ends without a read. Followers from `/me?fields=followers_count`. A reel is also asked for `ig_reels_avg_watch_time` → `avg_watch_ms`; if Instagram refuses that request for good, the others are asked for again without it. Meta's reference names no unit, and Kronaut reads it as milliseconds (see [Provider facts](../reference/provider-facts.md)). An album's children have no insights; only the album is read.
  - **Threads:** with the insight scope, `/{media-id}/insights` (`views`, `likes`, `replies`, `reposts`, `quotes`, `shares`) and `followers_count` from `threads_insights`. Without it, Threads has no analytics.
  - **YouTube:** `videos:batchGetStats` (50 ids a request, its own quota bucket) gives `viewCount` → `views`, `likeCount` → `likes` and `commentCount` → `comments`; the counts are digit strings, and one that isn't, or is too large, is NULL. A video listed in `failedVideoIds` or missing from the response is `transient`, so the attempt cap ends it. A second call to the YouTube Analytics API (`reports.query`, by `video`, up to today in Pacific time) gives the videos that answered `estimatedMinutesWatched` → `watch_ms` and `averageViewDuration` → `avg_watch_ms`; `youtube.readonly` covers it, so nobody reconnects. Its data is 48 to 72 hours old, so a video without a row is NULL until a later pull, and the post page says that the newest views can be missing (without a day, since an unchanged number keeps its old `observed_at`). The total comes in whole minutes: 0 beside an average above 0 is stored as NULL. That API is switched on separately in Google Cloud and has its own quota, so any failure of this call, whatever its kind, keeps the counts, leaves the watch time out of this pull (not written), logs a warning and never stops the channel; after a `transient` one, a 403 that names a limit of the moment included (`rateLimitExceeded`, for example), the videos are read again. Followers are `subscriberCount` from `channels.list part=snippet,statistics mine=true`, NULL when `hiddenSubscriberCount` is set; the same read returns the channel's title, custom URL and channel URL, which refresh the stored profile (ADR-0060).
  - **Discord:** one message read per post (`GET /webhooks/{id}/{token}/messages/{id}` for a webhook channel, `GET /channels/{id}/messages/{id}` as the bot); `reactions` is the sum of the message's reaction counts, 0 without any. Unknown Message (`10008`) is permanent `not_found`. No follower count.
  - **Pinterest:** one `GET /v5/pins/{pin_id}/analytics` per Pin (the multi-Pin endpoint is in beta and not open to every app); `IMPRESSION` → `views`, `SAVE` → `saves`, `OUTBOUND_CLICK` → `link_clicks`, `TOTAL_REACTIONS` → `reactions`, `TOTAL_COMMENTS` → `comments`. It reads `lifetime_metrics`, and for a metric missing there `summary_metrics` over the last 90 days, which spans the whole pull window. 404 is permanent `not_found`. Followers are `follower_count` from `GET /v5/user_account`, which also refreshes the stored profile. Storing them is ADR-0065.
  - **X:** `GET /2/tweets?ids=` (up to 100 ids a request) with `tweet.fields=public_metrics` gives `like_count` → `likes`, `retweet_count` (or `repost_count`, the name in the API reference) → `reposts`, `reply_count` → `replies`, `quote_count` → `quotes`, `bookmark_count` → `bookmarks` and `impression_count` → `views`. Non-public and organic metrics aren't requested. An id in `errors[]` as `resource-not-found` or `not-authorized-for-resource` (deleted, or made private) is permanent `not_found`; any other problem, or an id in neither list, is `transient`; a 404 for the whole request is `transient` too, so it never counts as a deleted post. Followers are `public_metrics.followers_count` from `GET /2/users/me?user.fields=public_metrics`, which also refreshes the stored profile; a token for another user is `channel_missing`. Each read is billed (ADR-0068), so X has its own schedule, below.
  - **Facebook:** the public counts as before; with `read_insights` also `post_media_view` → `views` and `post_total_media_view_unique` → `reach`. A Page under 100 likes gets no insights, which is NULL, not 0. On all three, an insights call that fails with a permission or "not enough viewers" error (codes 10 and 200) gives NULL for the insight metrics. On Instagram and Facebook, whose basic counts were already read, any other `permanent` failure of the insights call gives NULL too, and a `transient` one leaves the insight metrics out of this pull (not written), keeping the basic counts, and the post is read again. On all three, a read of numbers takes only a known refusal as final: a missing permission (codes 3, 10 and 200 to 299), a post or metric that doesn't exist (100) or, on Facebook, a post without insights (as code or subcode: 2874008 for a small Page, 2932001, 2932003 to 2932007 and 2932009 for one that isn't a public post of the Page itself or is of a kind that has none). A token error (190) stops the channel, also when the person first has to unlock the account. Any other 4xx that isn't a limit, one without a Graph code, a connection that Kronaut's own egress refuses and an answer that isn't the expected JSON are `transient`, so the cap per step ends them. On Instagram and Threads, code 341 and the limits per use case (80000 to 80014) are `rate_limited`; on Facebook, 341 and 80001. The wait is the one `X-Business-Use-Case-Usage` names, if it does. On Threads, whose insights are the only read, and for follower reads, other failures follow the rules below.
- **Metrics:** one vocabulary across networks, so a chart can compare channels:
  - post: `likes`, `reposts`, `replies`, `quotes`, `comments`, `shares`, `reactions`, `bookmarks`, `views`, `reach` (unique accounts reached, as the network estimates it), `saves` (Pinterest saves to a board), `link_clicks` (clicks through to the post's link), `watch_ms` (total watch time) and `avg_watch_ms` (average watch time per view), both in whole milliseconds;
  - account: `followers` (Mastodon, Bluesky, Instagram, Threads, YouTube subscribers, Pinterest and X; a Facebook Page's `followers_count` needs `pages_read_user_content`, which Kronaut doesn't request).
  - Each provider maps only what its API documents (Mastodon favourites → `likes`, reblogs → `reposts`; Facebook reactions summary and Discord reaction counts → `reactions`). A metric a provider never reports is absent, not NULL; a metric it reports but left out of this response is NULL.
- **What is pulled:** each destination whose main post is live (`published_at` and `remote_id` set, whatever became of its later parts) on an `active` channel whose manifest has `capabilities.analytics`. For a thread, only the first item. Pulls happen 1 h, 6 h, 24 h, 3 days, 7 days and 30 days after `published_at`, then stop. A provider may set its own offsets in the manifest's `analytics.pullHours` (ADR-0068); X pulls 1, 7 and 29 days after publishing.
- **Pulling:** the `analytics_pull` cron task (every 15 min) walks `sweep_workspaces` and, inside `withTenant()`, loads the due rows of `destination_metric_pulls` (up to 25 per channel and 100 per workspace). It then asks the credential broker, outside any transaction, with one `analytics.post` per channel. The app names the destinations; the broker finds their ids on the network, opens the credential, makes one `analytics` call (Bluesky up to 25 posts a request; Mastodon at most 20 single reads per channel per run, to stay inside the server's per-IP budget; a post left unread stays due without using an attempt), and answers with numbers and outcomes only. The app writes each channel's results in its own `withTenant()`: a `post_metric_snapshots` row for each metric whose value differs from the latest one, and `next_pull_at` moved to the first step still ahead, so steps missed during downtime aren't pulled one after another.
  - The pull row is created when finalize or verify confirms the main post, so a thread whose parts still wait is measured from its publish time; marking a post published by hand doesn't create one.
  - **Followers:** every `active` channel whose provider has `accountMetrics` is read once per UTC day (`account_metric_pulls.checked_on`, up to 50 channels per workspace per run), independent of post pulls; a provider's `analytics.followersEveryDays` stretches that to once every that many UTC days (X: 7). An `account_daily_metrics` row is written only when the count changed. When the read also returns a `profile`, the broker overwrites the channel's name, handle and profile URL, only while it is still `active`. A `transient` failure retries on the next runs, up to 3 times a day; `rate_limited` waits until the reset time (at least 15 min and at most 3 h ahead, `account_metric_pulls.retry_after`) and `credits_depleted` 24 h; a channel or app that is switched off is asked about again in an hour; any other failure marks the channel checked for the day.
- **Failures:**
  - `rate_limited` stops that channel for this run and moves its rows to the reset time (at least 15 min and at most 3 h ahead).
  - `permanent` `credits_depleted` (an X app out of credits) stops that channel for this run and moves its rows 24 h ahead without using an attempt, so a top-up resumes the pulls (ADR-0068).
  - `transient` retries on the next run, up to 3 times per step; then the step is skipped. A post that a provider returns with numbers and a `transient` failure lacks a part of them: the numbers are written and the step is retried the same way.
  - `permanent` (the post was deleted at the network) ends the pulls for that destination. With the manifest's `analytics.purgeOnMissing` (X), a post the network reports `not_found` also loses its `post_metric_snapshots`, since X's Developer Policy requires deleting stored content that was deleted or made private on X; a failed request never purges. Bluesky reports a post missing from `getPosts` as `transient`, since the AppView also leaves out posts that aren't indexed yet.
  - `auth_expired`/`auth_revoked`/`app_config`, unreadable credentials, a missing provider or an app that is switched off stop the channel for this run and move its rows 1 h ahead, so one stuck channel never blocks the others; flagging the account stays with the token refresh and publish paths. Unreadable credentials are counted apart and don't fail the cron run.
  - With the broker down the run ends at once; everything due stays due and no attempt is counted. A broker that goes away in the middle fails only the channels asked meanwhile, which stay due too.
  - Pulls never change a destination's state and never retry a publish.
- **Provenance:** every snapshot stores the provider, its API version and when that channel was read (`observed_at`), so a chart can say where a number came from.
- **API (`analytics:read`):**
  - `GET /v1/workspaces/:id/posts/:postId/metrics`: per destination, the latest value and `observed_at` of each metric, plus its snapshots.
  - `GET /v1/workspaces/:id/channels/:channelId/metrics?from&to`: the daily follower counts, plus `before`, the last value before `from`, since a stable count has no rows in the range.
    - **Best times (`bestTimes`):** up to three times whose posts did better than similar ones at other times, whatever `from` and `to` say. Plain counting in Postgres and the server, no AI ([ADR-0118](../adr/0118-people-bring-their-own-agent.md)), and nothing is scheduled by it.
      - **Which posts:** live destinations of the channel published 8 to 188 days ago (at most 1,000, as whole days drawn from all the time, so a busy channel still reaches back three months) whose post isn't deleted, each with its last value up to the read of its first week, so every post is compared at the same age. That read must have succeeded between 7 and 8 days after publishing (`destination_metric_pulls.week_read_at`), whether or not it found new numbers; a post read later or never is left out, and so is one whose read lacked a part because of a passing failure, or missed a metric the post had before (insights that failed, for example). Posts read before `week_read_at` existed count only when that read changed a number, the views where the post has them. A restricted key counts only posts it may read whole.
      - **Measure:** views. Where fewer than 20 posts have views and more have engagements, engagements: the sum of the engagement metrics that all counted posts of that type report. So posts read with more metrics (after a reconnect for insights, say) don't score higher, and a post whose metric the network left out isn't dropped. Likes are different: missing ones are hidden, not 0, so while most posts of the type show theirs, the few that hide them are left out.
      - **Times:** weekdays or weekend × hour, in the workspace's time zone. A time needs 5 posts in periods that also have posts at another time. `minute` is the step of five minutes most of its posts went out in, and `nextAt` the next such moment.
      - **What is taken out first** (`best-times/lead.ts`, least squares on the logarithm of the value): the period (4 weeks; 2 from 60 posts on, 1 from 120 on), the day of the week, the type apart for weekdays and weekends, a trend per type, and how many posts went out that day. From 200 posts on also what a type or the weekend does in each four weeks, a type on each day of the week, and a trend per day of the week. Posts far off the rest are pulled in to twice the usual spread. So a time is compared with similar posts, not with a different audience, a growing channel or reels.
      - **`ratio`:** what a typical post at the time got over what it would have got at another time, with the time itself counted as an explanation, so its good posts aren't pulled in as outliers. A usual number below 1 counts as 1. It must be at least 1.2 (compared before rounding), and so must the plain lead over all other posts of the same type and kind of day: an hour used only on days with one other, bad hour isn't good yet. Where some weekdays have their own hours, the ratio says how much better the time is than the other hours of those same weekdays, so it can be higher than against all posts. With few posts the ratio of a named time tends to be too high, because only clear leads are named.
      - **Not by chance:** each calendar week has one vote, the lead of the time's posts in that week. The votes must agree more than chance allows (one-sided 0.05, divided by the number of times compared). The weaker half of the weeks must show the lead by itself, so a few good weeks can't name an hour. The leads of the four-week stretches must agree more than three of them can, so no time is named before the fourth stretch begins, after about three months of posts. An hour that is always tied to one day of the week or type gives no answer.
      - **How well it works:** `simulation.test.ts` runs channels whose hour makes no difference while something else does: weekends, one good weekday, growth, a jump, reels, effects that come and go, campaigns, a few good weeks, flops, viral posts, tiny numbers, bursts, the same hours every day. In each, about 1 channel in 20 gets a time at most, from 60 to 400 posts, but up to 1 in 7 just below 200 posts when a strong effect comes and goes. With four posting hours, a time with twice the views is found in about 1 of 7 channels with 60 posts, half with 120 and 3 of 4 with 200; with three fixed hours a day in a third, 8 of 10 and 19 of 20. The more hours the posts are spread over, the longer it takes: with eight hours in about 1 of 5 channels with 200 posts and half with 290, with twelve in about 1 of 6 with 290. A wrong hour isn't named instead.
      - **What it can't tell apart:** something that always goes with the hour, such as better content or ads at that time. When the posts of a day take views from each other, the first or the last hour of the day gets the most and is named. When each later post loses half, that is 1 of 4 channels with 200 posts at random hours and nearly all with 400. With fixed hours every day it is half of them with 60 posts and nearly all with 120, because the order in the day is the hour itself and nothing can take it out. An hour that shares some days with the best hour and others with a very bad one can be named beside the best. Below 200 posts, a strong effect of some weeks (three or four times the views) can still name an hour that got most of the posts just then, in up to 1 of 7 channels.
      - **Too few posts:** below 20 measured posts `times` is empty, and `posts` and `postsNeeded` say how many are missing. No time that stands out also leaves `times` empty.
      - **Null:** for a network without analytics, and for one whose manifest sets `analytics.noDerivedMetrics` (YouTube).
      - An agent reads the same through `get_channel_metrics`; its choice of time still goes through the usual approval.
  - `GET /v1/workspaces/:id/analytics/summary?from&to&channel&brand&group&publishType`: what was published in a range of UTC dates (by publish time, both included; default from 30 days before today up to today, at most 366) and how it did, from the latest value of each metric.
    - **Sums:** per channel and in all, the count of published destinations (a post on three channels counts three times) and the sum of each metric but the two of watch time, which only the top posts carry (`SUMMED_METRICS` in `@kronaut/core`): an average can't be summed, and YouTube allows adding up its data only for one content owner. A metric no network reported is absent; one reported only as missing is NULL. A destination counts under its publish day however late its numbers arrive, so the route has no "engagements per day" series: each destination is read at most six times, which can't carry one. The Analytics page's trend shows views and engagements by publish day (by week over 31 days) from the same `days`, and says that newer posts are still growing.
    - **Engagements:** `likes`, `reposts`, `replies`, `quotes`, `comments`, `shares`, `reactions`, `bookmarks` and `saves` added up (`ENGAGEMENT_METRICS` in `@kronaut/core`); `views`, `reach`, `link_clicks` and the watch times stay out. `viewed` holds the engagements and views of only the destinations that report both, so an engagement rate never divides by the views of a network that reports none.
    - **Also returned:** each channel's daily follower counts as in the channel route, the publish days that have a destination, and the 10 destinations with the most engagements, each with the start of the text its channel published (its own version, where it has one).
    - **Cost:** Postgres folds the range into one row of per-channel sums, per-day totals and the top 10; the server holds at most one object per channel, 366 day objects and 10 posts, whatever the number of destinations. The database still reads every published destination in the range (`ix_dest_published`) and its latest metrics once per request.
    - **Filters:** `channel`, `brand` (`none` for channels without a brand) and `group` narrow the channels; an unknown id gives an empty summary. `publishType` narrows the destinations to one publish type and leaves follower counts whole, since a network counts followers per channel; a malformed one gives an empty summary. All of them combine.
    - **Access:** a restricted key gets only its channels, and only posts it could read one by one, so a post that also goes to a channel outside its scope is left out. A key without `posts:read` gets no excerpt and no link; one without `groups:read` gets 403 for `group`.
    - **MCP:** an agent reads it with `get_analytics_summary` (ADR-0128).

