# ADR-0087: A TikTok post needs a person's consent, never a standing approval

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Frederik Schlentc
- **Area:** Providers, content & approval
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Publishing pipeline](../architecture/05-publishing-pipeline.md), [Security](../architecture/06-security.md), [Frontend](../architecture/08-frontend.md)
- **Amends:** [ADR-0084](0084-standing-approval-for-an-api-key.md) (what a standing approval may cover), [ADR-0063](0063-per-account-setting-options.md) (live options for one provider)

## Context

TikTok's content-sharing guidelines for Direct Post (checked 2026-12-06, pages updated 25–30 Nov 2026) set rules for the screen where a post is made:
- The creator's nickname and the privacy options come from `creator_info`, read when that screen opens.
- The user picks the privacy level by hand from those options, with no default.
- The comment, duet and stitch toggles start unchecked, and a toggle the creator has disabled is greyed out.
- Commercial disclosure starts off. Once on, "Your brand" or "Branded content" must be chosen, and branded content can't be private.
- The music-usage consent text sits before the button, and content goes to TikTok only after the user's express consent.

The guidelines don't mention scheduling.

Kronaut lets an API key write posts, and ADR-0084 lets a key schedule them with no person looking at each one. An agent that picks the privacy level, or a standing approval that sends a TikTok post nobody consented to, breaks the guidelines. TikTok can revoke an app for that.

ADR-0063 keeps per-account options in the stored `capabilities` and rejects loading them live. TikTok asks for the privacy options to be read when the screen opens.

## Decision

**The TikTok settings are a person's consent, given in a session.**
- The settings are privacy level, allow comment, allow duet, allow stitch, commercial disclosure and its kind.
- They are stored on the destination with the member who set them and when.
- Only a session route writes them. No API key or MCP tool can set or change them, and the provider schema refuses them in a key's write.
- An agent may draft a TikTok post. Its TikTok destination stays without consent until a person opens it.

**The consent screen reads `creator_info` live** through a session-only route that calls the provider:
- The route shows the nickname, the privacy options, the disabled toggles and the maximum video length.
- It is the one provider call a route makes outside connect and publish. That is the exception to ADR-0063, for this provider only. Its failure shows "TikTok can't be reached; try again" and saves nothing.
- Privacy has no default. Toggles start unchecked, and disabled ones are greyed out. Branded content disables "Only me". The music-usage text, plus the branded-content policy text when it applies, sits before the confirm button.

**Consent binds the content.**
- A change to the post's text, media or the TikTok settings by anyone clears the consent, and the destination goes to `draft`. Moving the time doesn't clear it.
- The guidelines say content is sent "after" consent. Kronaut sends it at the scheduled time, so the consent screen says when the post will go out.

**A TikTok destination needs a person's consent before it can be scheduled,** on top of any approval the policy asks for.
- **Standing approval never covers TikTok.** A standing approval can't be granted on a TikTok channel. A key that schedules a TikTok destination is refused with `consent_required`, whether or not a standing approval exists.
- A key may schedule a TikTok destination only if a person consented and the post is approved the normal way. Even an approval by the key's own sponsor needs the consent first.

**At publish the provider reads `creator_info` again.**
- If the consented privacy level is no longer offered, the destination fails as permanent `privacy_level_option_mismatch` and sends nothing.
- If the creator can't post now, it is a transient error.
- A video longer than `max_video_post_duration_sec` fails as permanent `video_too_long`.

## Options considered

- **Chosen:** the decision above.
- Rejected: an agent sets the TikTok settings and a person approves as usual. The approver sees a privacy level someone else picked, which the guidelines forbid.
- Rejected: keep TikTok out of agents entirely. Drafting by an agent is allowed, since the person still makes every choice TikTok asks for.
- Rejected: store `creator_info` at connect, per ADR-0063. The guidelines ask for it when the screen opens, and the options change when an account goes private or public.
- Rejected: let a standing approval cover TikTok with defaults stored on the grant. A default privacy level is what the guidelines forbid.

## Consequences

- TikTok posts always pass through a person. Agent campaigns that include TikTok wait for that person, and `get_publish_status` reports `consent_required` for those destinations.
- Unaudited TikTok apps post as "Only me" to private accounts, at most 5 posting users per app in 24 hours. TikTok's audit refuses "a utility tool" for accounts "you or your team manages", so most self-hosted installs will stay in that mode. The provider ships `experimental`, and its setup guide says so.
- One provider calls the network from a session route. Its rate limit is 20 per minute per user token. The route uses the workspace's limiter, and a 429 shows "try again in a minute".
- Revisit when: TikTok publishes a rule for scheduled posts, its audit accepts scheduling tools, or a second provider asks for live options.
