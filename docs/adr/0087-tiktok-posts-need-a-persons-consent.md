# ADR-0087: A TikTok post needs a person's consent, never a standing approval

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Security](../architecture/06-security.md)
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (no standing approval on a TikTok channel), [ADR-0063](0063-per-account-setting-options.md) (a live options hook beside the stored one), [ADR-0043](0043-effective-provider-availability.md) (TikTok is built for self-hosters too, not hosted-only)

## Context

TikTok's content-sharing guidelines for Direct Post (K1 in [Provider facts](../reference/provider-facts.md), re-checked 2026-12-06) set rules for the screen where a post is made:
- The creator's nickname and the privacy options come from `creator_info`, read when that screen opens.
- The user picks the privacy level by hand from those options, with no default.
- The comment, duet and stitch toggles start unchecked, and a toggle the creator has disabled is greyed out.
- Commercial disclosure starts off. Once on, "Your brand" or "Branded content" must be chosen, and branded content can't be private.
- The music-usage consent text sits before the button, and content goes to TikTok only after the user's express consent.

The guidelines say nothing about scheduling.

Kronaut lets an API key write posts, and ADR-0084 lets a key schedule them with no person looking at each one. If an agent picked the privacy level, or a standing approval sent a TikTok post nobody consented to, Kronaut would break the guidelines, and TikTok can revoke an app for that.

ADR-0063 keeps per-account options in the stored `capabilities` and rejects loading them live. TikTok, though, asks for the options to be read when the screen opens.

## Decision

**The TikTok settings are post settings that only a person writes.**
- The settings: `privacyLevel`, `allowComment`, `allowDuet`, `allowStitch`, `disclosure` (off, `your_brand`, `branded_content` or both).
- They live in the destination's `settings` like any provider setting. The content hash of [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md) already covers them.
- A draft may lack them. Scheduling requires them: without them it is refused with `preflight_failed`, detail `tiktok_settings_missing`. That refusal applies to a person and to a key.
- **A key never writes them.** A key's write that sets or changes a TikTok destination's settings is refused with `forbidden`, detail `tiktok_settings_person_only`. `authorize()` checks this in the post write routes, on top of the shape check of ADR-0063, so `draft_campaign` and `update_draft` refuse it too.

**A person's act is the consent.** No separate consent record or state is added. Consent happens in one of two ways:
- **A person schedules** the post in the composer, after setting the TikTok settings there.
- **A person approves** the destination. The approval screen shows the same TikTok panel. A destination without the settings can't be approved (`preflight_failed`, `tiktok_settings_missing`): the approver sets them first. That is an ordinary edit, so the post's next approval request carries the new hash.

Who may consent is who may already do the act; consent isn't a separate permission:
- Scheduling: `posts:schedule` on the post's channels, from a session. A key holds `posts:schedule` too, but it never consents (see below).
- Approving: `approvals:decide` on the post's channels, with the self-approval rules of ADR-0077 and the 12 h recent-authentication rule of [Security](../architecture/06-security.md), as for any approval.
- A review-link reviewer never consents. A reviewer can't see the live panel, so a reviewer's decision can't approve a request that holds a TikTok destination. The review-links ADR, still to come, keeps that.

Every later change to the content re-asks a person through the existing rules: it changes the hash, and an approval of the old hash no longer binds (ADR-0084, ADR-0085). The destination must be unscheduled before it can be edited, as for any post.

**Consent is to the content and the TikTok settings, not to a time.** The guidelines don't mention scheduling. An approval binds the schedule only as [ADR-0011](0011-schedule-bound-as-columns.md) and the policy say, so a key may move an approved post within the request's tolerance, or freely when the request was unbound, as `reschedule_post` and `unschedule_post` ([ADR-0086](0086-mcp-planning-tools.md)) allow. The panel shows the time the post is scheduled for when it has one; it doesn't promise that time.

**No automatic path schedules to TikTok:**
- **Standing approval never covers TikTok.** Granting one on a TikTok channel is refused with `forbidden`, detail `standing_not_allowed_for_provider`. A key scheduling a TikTok destination needs a person's approval, as for any key without a standing approval (`approval_required`).
- **The manifest sets `manualOnly`** ([ADR-0064](0064-manual-only-providers.md)). So queue-mode RSS feeds, the evergreen fill and repeats (series occurrences) never schedule to TikTok. A key may still schedule a single post a person approved, as ADR-0064 allows for API grants.
- **A copy never carries consent or the TikTok settings.** A duplicate (`posts.duplicate`, by a person or a key), a series occurrence and an evergreen copy start without them, so a person chooses again on the copy.

**The TikTok panel reads `creator_info` live.**
- A new optional manifest hook, `liveAccountOptions(ctx)`, makes the call. `accountSettingOptions` stays offline, as ADR-0063 says.
- It is served by a session-only read route. The route shows the nickname, the privacy options, the disabled toggles and the maximum video length.
- It takes a token from a bucket keyed on the account and the `creator_info` endpoint ([ADR-0022](0022-provider-rate-buckets-in-postgres.md)), so opening panels never starves the publish calls. TikTok limits each endpoint per user token: `creator_info` 20 per minute, video init 6, status fetch 30.
- On a failure the panel says TikTok can't be reached, and the settings can't be confirmed until a read succeeds.

The panel follows K1:
- Privacy has no default, and toggles start unchecked. Disabled toggles are greyed out.
- Branded content disables "Only me".
- While the TikTok app isn't audited (its `review_state`, ADR-0043), the panel offers only "Only me" and greys out branded content with the reason: an unaudited app may post only `SELF_ONLY`, and branded content can't be private.
- The music-usage text, plus the branded-content policy text when it applies, sits before the schedule or approve button.
- It says that TikTok may take a few minutes to show the post after it is sent.

**At publish the provider reads `creator_info` again** before it sends anything:
- If the stored privacy level is no longer offered, the destination fails permanently with TikTok's own `privacy_level_option_mismatch`. A person sets the settings again and re-sends.
- If the creator has since disabled comments, duets or stitches, the post goes out with that interaction disabled. That is stricter than what the person allowed and matches the creator's own account setting, so it doesn't fail.
- If the video is longer than `max_video_post_duration_sec`, it fails permanently with the existing `duration_too_long` (`@kronaut/compose`). The composer's validation checks the same limit beforehand.
- TikTok's other refusals map as the provider's error table says. `spam_risk_too_many_posts` is a daily rate limit. Bans and spam refusals are permanent.

## Options considered

- **Chosen:** the decision above, built on the content hash, approvals, `manualOnly` and existing error codes, with no new state, reason, column or error code.
- Rejected: a separate consent record with its own clearing and a `consent_required` state. It duplicates what the approval hash and the approval already do, and needs a migration and a new status field.
- Rejected: an agent sets the TikTok settings, and a person approves as usual. The approver would see a privacy level someone else picked, which the guidelines forbid.
- Rejected: keep TikTok out of agents entirely. An agent may draft, because the person still makes every choice TikTok asks for.
- Rejected: store `creator_info` at connect, per ADR-0063. The guidelines ask for it when the screen opens, and the options change when an account goes private or public.
- Rejected: let a standing approval cover TikTok with defaults stored on the grant. A default privacy level is what the guidelines forbid.

## Consequences

- TikTok posts always pass through a person. An agent's campaign that includes TikTok waits at `draft` with an open approval request, which `get_publish_status` already shows. The [Connect an agent](../guides/connect-an-agent.md) guide says so.
- Unaudited TikTok apps post as "Only me", from private accounts, with at most 5 posting users per app in 24 hours (K1, K2). The audit policy was read in November 2026 and could not be re-read on 2026-12-06 (the page answered 401). It refused "a utility tool" for accounts "you or your team manages", so most self-hosted installs will probably stay private-only. The manifest's `availability.caveatKey` ([ADR-0036](0036-provider-manifest-contract.md)) says so on the channel.
- TikTok is built for self-hosters as well. This amends ADR-0043, which called TikTok "hosted-only in practice": a private-only TikTok is still usable, and the audit may be passed by some installs. A self-hoster brings their own TikTok app. Its `client_secret` is registered into their install like any provider app and never sits in the repo, which K1 forbids for open source.
- One provider makes a network call from a session read route, limited by its own endpoint bucket.
- Revisit when: TikTok publishes a rule for scheduled posts, its audit accepts scheduling tools, or a second provider needs live options.
