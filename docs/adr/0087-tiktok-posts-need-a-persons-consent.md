# ADR-0087: A TikTok post needs a person's consent, never a standing approval

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md)
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (no standing approval on a channel that needs consent), [ADR-0063](0063-per-account-setting-options.md) (a live options hook beside the stored one), [ADR-0043](0043-effective-provider-availability.md) (TikTok is built for self-hosters too, not hosted-only), [ADR-0064](0064-manual-only-providers.md) (a CSV import can't schedule to a provider that needs consent)
- **Extends:** [ADR-0036](0036-provider-manifest-contract.md) (manifest fields `consentSettings` and `liveAccountOptions`)

## Context

TikTok's content-sharing guidelines for Direct Post (K1 in [Provider facts](../reference/provider-facts.md), re-checked 2026-12-06) set rules for the screen where a post is made:
- The creator's nickname and the privacy options come from `creator_info`, read when that screen opens.
- The user picks the privacy level by hand from those options, with no default.
- The comment, duet and stitch toggles start unchecked, and a toggle the creator has disabled is greyed out.
- Commercial disclosure starts off. Once on, "Your brand" or "Branded content" must be chosen, and branded content can't be private.
- The music-usage consent text sits before the button, and content goes to TikTok only after the user's express consent.

The guidelines say nothing about scheduling.

Kronaut lets an API key write posts, and ADR-0084 lets a key schedule them with no person looking at each one. If an agent picked the privacy level, or a standing approval sent a TikTok post nobody consented to, Kronaut would break the guidelines, and TikTok can revoke an app for that.

Approval requests can't be changed once opened (`trg_approval_request_guard`, `trg_ard_immutable`), and editing a destination voids an open request. So if the TikTok choices were ordinary `settings`, an approver who picks them would void the request they are deciding, and a new request would make them the requester.

ADR-0063 keeps per-account options in the stored `capabilities` and rejects loading them live. TikTok, though, asks for the options to be read when the screen opens.

## Decision

**The TikTok choices are a person's consent, not post settings.**
- The choices: `privacyLevel`, `allowComment`, `allowDuet`, `allowStitch` and `disclosure` (`{yourBrand, brandedContent}`).
- A new optional manifest field, `consentSettings`, holds their Zod schema. It has no defaults: every field must be sent, and the panel sends the toggles as `false` until the person checks them. A refinement refuses branded content with `SELF_ONLY` (Zod's `custom` issue on `disclosure`). TikTok sets it.
- They are not in the destination's `settings`, so they are not in the content hash of [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md), which is unchanged. TikTok's other post settings (the cover frame, say) stay in `settings` as usual.
- No write path for content takes them: `posts.create`, `posts.update`, `posts.import`, `posts.duplicate`, `draft_campaign` and `update_draft` have no field for them, so those paths need no filtering. Only the approve decision and a person's schedule carry them (below), and no MCP tool does.

**Consent is stored in a new insert-only table, `destination_consents`.** A new migration in the TikTok provider build PR adds it. The migration is expand-only (a new table, nothing existing changes) and sets `lock_timeout`, as every migration does.
- Columns:
  - `workspace_id`, `id` (uuidv7), primary key `(workspace_id, id)`.
  - `destination_id`, with a composite foreign key `(workspace_id, destination_id)` to `post_destinations` `ON DELETE CASCADE`.
  - `content_hash`, `content_hash_v`: the destination's frozen hash the person consented to.
  - `settings jsonb`: the choices, parsed by the manifest's `consentSettings`.
  - `via text NOT NULL CHECK (via IN ('approve','schedule'))`.
  - `request_id`, with a foreign key `(workspace_id, request_id, destination_id)` to `approval_request_destinations`. `CHECK ((via = 'approve') = (request_id IS NOT NULL))`.
  - `user_id NOT NULL REFERENCES users`, `created_at`.
  - An index on `(workspace_id, destination_id, content_hash, created_at DESC)`, and one on `(workspace_id, request_id, destination_id)` for the foreign key.
  - A partial `UNIQUE (workspace_id, request_id, destination_id, user_id) WHERE via = 'approve'`: one row per approver and request, so a later insert can't replace a choice without a new decision.
- A `BEFORE INSERT` trigger refuses any actor but `user:` and requires `user_id = app_actor_id('user')`; this is the database backstop that no key or reviewer writes consent.
  - For `approve`, the request must be open and hold an approve decision by that user, and `content_hash` must equal the request's hash for that destination.
  - For `schedule`, `content_hash` must equal the destination's current frozen `content_hash`.
  - Write order, in one transaction: on approve, the consent rows go in after the decision is inserted and before the request is settled, since settling may close it; on schedule, after the freeze.
- `forbid_update` on `UPDATE`. The app role gets `SELECT` and `INSERT` only, with the same row-level security as the other tenant tables. Rows go away only with their destination.
- **Consent goes stale by itself.** Only a row whose `content_hash` and `content_hash_v` equal the hash recomputed from the destination's current content counts. The approval check at the claim (`checkClaimContent`) recomputes the hash the same way; the consent check also compares the version and runs for unbound destinations too. Any change to the text, media, settings or signature changes the hash, so no clearing logic is needed. A new `CONTENT_HASH_V` also makes old consents stale; a person consents again.

**Which consent counts**, at schedule and again at the claim:
- A destination bound to an approval request (`approval_request_id`): the newest row from that request with a matching hash.
- An unbound destination: the newest `schedule` row with a matching hash.
- In both cases a row created before the destination's last `publish_attempts` row with `outcome = 'permanent'` doesn't count. A permanent failure such as `privacy_level_option_mismatch` therefore always needs fresh consent. Every other outcome, such as `retry_not_sent`, `rate_limited` or `auth_expired`, leaves consent alone, so automatic retries go on.
- A consent provider never binds or rebinds a destination to an approved request whose consent no longer counts (`bindings.ts` skips it), so a stale approval can't be picked up again on a same-hash reschedule.

**A person consents in one of two acts.** Consent isn't a separate permission; it is whoever may already do the act.
- **Approving** (`approvals.decide`, session only): `approvals:decide` on the post's channels, with the self-approval rules of ADR-0077 and the 12 h recent-authentication rule of [Security](../architecture/06-security.md).
  - The decision body gains `consent`, keyed by destination id. An approve decision must carry it for every destination of a consent provider in the request; without it the decision is refused with `422 unprocessable`, detail `setting_required` at `body.consent.<destinationId>.<field>`. Reject and request-changes decisions carry none.
  - With more than one required approval, every approver picks by hand and each decision stores its own row. The newest counts, so the last approver's choices win.
  - A review-link reviewer can't see the live panel and can't write consent, so a reviewer can't approve a request that holds a TikTok destination. The review-links ADR, still to come, keeps that.
- **Scheduling** (`posts.schedule`, `posts.reschedule` and `destinations.send_again`, from a session): `posts:schedule` on the post's channels; no recent-authentication rule, as for any schedule.
  - The body gains the same optional `consent`. It is needed only for an unbound destination without a counted consent.
  - A key that sends `consent` is refused with `403 forbidden`. The MCP schemas don't have the field.
  - Consent for a destination bound to an approval comes only from that approval. A person sending it there is refused with `403 forbidden`, so a schedule can't change what an approver chose.

**An agent's flow needs no new step.**
- A key drafts the post, TikTok destination included, and calls `request_approval`. The request opens as for any post: preflight doesn't look for consent.
- The approver opens the request, sees the TikTok panel, makes the choices and approves, all in one decision.
- The key then schedules with `schedule_approved_post`. The binding and the approver's consent both match the frozen hash.

**Without a counted consent, nothing is sent.**
- Scheduling a destination that has none is refused with `422 preflight_failed`, detail `setting_required` at `destinations.<n>.consent.<field>`, the same code `requiredSettings` uses. That covers `posts.schedule`, `posts.reschedule`, `destinations.send_again`, `posts.import` and the MCP `schedule_approved_post`.
- At the claim, a destination without one goes to `draft`/`approval_voided`, as a lost approval does today. In normal use this never fires.

**No automatic path schedules to TikTok:**
- **Standing approval never covers it.** A standing approval can't carry consent, which belongs to one content hash. Granting one on a channel whose provider has `consentSettings` is refused with `422 unprocessable`, detail `cannot_schedule` at `body.channelId` (`standing_approvals.grant`). A key scheduling a TikTok destination therefore always needs a person's approval (`approval_required`).
- **The manifest sets `manualOnly`** ([ADR-0064](0064-manual-only-providers.md)). So queue-mode RSS feeds, the evergreen fill and repeats (series occurrences) never schedule to TikTok. A key may still schedule a single post a person approved, as ADR-0064 allows for API grants.
- **A copy never carries consent.** Consent rows belong to one destination id, so a duplicate (`posts.duplicate`, by a person or a key), a series occurrence and an evergreen copy start without one, and a person chooses again.
- **CSV import** can't carry consent. A row with a TikTok destination that the import would schedule is refused (`setting_required`), and since the import is all-or-nothing, nothing is kept. A row that opens an approval request, because the policy asks for one, goes through, and the approver consents. A key's import follows the key's rules.

**Consent is to the content and the TikTok choices, not to a time.** The guidelines don't mention scheduling. An approval binds the schedule only as [ADR-0011](0011-schedule-bound-as-columns.md) and the policy say, so a key may move an approved post within the request's tolerance, or freely when the request was unbound, as `reschedule_post` and `unschedule_post` ([ADR-0086](0086-mcp-planning-tools.md)) allow. A re-freeze that keeps the hash keeps the consent. The panel shows the time the post is scheduled for when it has one; it doesn't promise that time.

**The TikTok panel reads `creator_info` live.**
- A new optional manifest hook, `liveAccountOptions(ctx)`, makes the call. `accountSettingOptions` stays offline, as ADR-0063 says.
- It is served by a session-only read route. The route shows the nickname, the privacy options, the disabled toggles and the maximum video length.
- It takes a token from a bucket keyed on the account and the `creator_info` endpoint ([ADR-0022](0022-provider-rate-buckets-in-postgres.md)), so opening panels never starves the publish calls. TikTok limits each endpoint per user token: `creator_info` 20 per minute, video init 6, status fetch 30.
- On a failure the panel says TikTok can't be reached, and the person can't approve or schedule the TikTok destination until a read succeeds.

The panel follows K1. It appears in the composer when a person schedules, and on the approval screen:
- Privacy has no default, and toggles start unchecked. Disabled toggles are greyed out.
- Branded content disables "Only me".
- While the TikTok app isn't audited (its `review_state`, ADR-0043), the panel offers only "Only me" and greys out branded content with the reason: an unaudited app may post only `SELF_ONLY`, and branded content can't be private.
- The music-usage text, plus the branded-content policy text when it applies, sits before the schedule or approve button.
- It says that TikTok may take a few minutes to show the post after it is sent.
- For a destination an approval binds, the composer shows the approver's choices read-only.

**At publish the provider reads `creator_info` again** before it sends anything:
- If the consented privacy level is no longer offered, the destination fails permanently with TikTok's own `privacy_level_option_mismatch`. Its consent no longer counts (above), so it needs fresh consent before it is sent again.
  - Unbound: a person's `destinations.send_again` carries `consent`.
  - Bound: `destinations.send_again` stays refused (`422 preflight_failed`, `setting_required`; a person sending `consent` there gets `403 forbidden`, as for any bound destination). The way out is a new route, `destinations.return_to_draft`, added in the build PR for consent providers: it takes a `failed` destination to `draft` (`unscheduled`), clears its frozen columns and its binding, and leaves the rest of the post alone. The database already allows `failed` → `draft`. It needs `posts:schedule` on the channel and is open to keys too, since it sends nothing (as `posts.unschedule` waives the approval for a key). It works only on destinations whose provider has `consentSettings`, so it never frees a standing approval's cap place. It refuses with `destination_live` when any item went out or may have (`confirmed` or `unconfirmed`). It checks the items directly, not through `refuseLive`, whose `unconfirmed` rule applies only to standing approvals, because a maybe-live post sent again would risk a duplicate public post. From draft a person schedules with `consent`, where the policy lets them, or a new approval is requested and the approver chooses again.
- If the creator has since disabled comments, duets or stitches, the post goes out with that interaction disabled. That is stricter than what the person allowed and matches the creator's own account setting, so it doesn't fail.
- If the video is longer than `max_video_post_duration_sec`, it fails permanently with the existing `duration_too_long` (`@kronaut/compose`). The composer's validation checks the same limit beforehand.
- TikTok's other refusals map as the provider's error table says. `spam_risk_too_many_posts` is a daily rate limit. Bans and spam refusals are permanent.

No new error code or destination state is added. The new detail values are the `consent` paths of `setting_required`; `cannot_schedule`, `forbidden`, `approval_voided` and `duration_too_long` already exist.

## Options considered

- **Chosen:** the decision above. The consent is a row a person writes with the approve decision or with a schedule, bound to the content hash. It needs one new table and one migration.
- Rejected: keep the choices in `settings` and the hash, and refuse any key write that touches them.
  - An approver who sets them edits the post, which voids the open request. A new request names the approver as requester, so their approval counts only with self-approval on.
  - The alternative, having a person fill the panel before any request opens, splits who chooses from who approves. That is the same problem as an agent choosing.
  - Every key write path (`posts.update`, `posts.import`, `posts.duplicate`, the clone in series and evergreen) would need a filter. "Touch" is hard to define on settings that have defaults and are stored whole. There is no database backstop.
- Rejected: a `consent_required` destination state with its own clearing rules. The content hash already says when consent is stale, and the claim already has a path back to draft.
- Rejected: an agent sets the TikTok choices, and a person approves as usual. The approver would see a privacy level someone else picked, which the guidelines forbid.
- Rejected: keep TikTok out of agents entirely. An agent may draft, because the person still makes every choice TikTok asks for.
- Rejected: store `creator_info` at connect, per ADR-0063. The guidelines ask for it when the screen opens, and the options change when an account goes private or public.
- Rejected: let a standing approval cover TikTok with defaults stored on the grant. A default privacy level is what the guidelines forbid.

## Consequences

- TikTok posts always pass through a person. An agent's campaign that includes TikTok waits at `draft` with an open approval request, which `get_publish_status` already shows. It needs no approval beyond what the policy asks for. A policy that relies on review-link reviewers can't approve TikTok, since they can't consent. The [Connect an agent](../guides/connect-an-agent.md) guide says so.
- The schema grows by one table, added with the TikTok provider. [Data model](../architecture/04-data-model.md) gains it in that PR. `approvals.decide`, `posts.schedule`, `posts.reschedule` and `destinations.send_again` gain an optional `consent` body field, and `destinations.return_to_draft` is new, so `pnpm gen:api` runs in that PR too.
- A CSV import that would schedule to TikTok is refused; such posts are imported under an approval policy or scheduled one by one.
- Unaudited TikTok apps post as "Only me", from private accounts, with at most 5 posting users per app in 24 hours (K1, K2). The audit policy was read in November 2026 and could not be re-read on 2026-12-06 (the page answered 401). It refused "a utility tool" for accounts "you or your team manages", so most self-hosted installs will probably stay private-only. The manifest's `availability.caveatKey` ([ADR-0036](0036-provider-manifest-contract.md)) says so on the channel.
- TikTok is built for self-hosters as well. This amends ADR-0043, which called TikTok "hosted-only in practice": a private-only TikTok is still usable, and the audit may be passed by some installs. A self-hoster brings their own TikTok app. Its `client_secret` is registered into their install like any provider app and never sits in the repo, which K1 forbids for open source.
- One provider makes a network call from a session read route, limited by its own endpoint bucket.
- Revisit when: TikTok publishes a rule for scheduled posts, its audit accepts scheduling tools, or a second provider needs live options or consent.
