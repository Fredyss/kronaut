# ADR-0123: A workspace can have the originals of published videos deleted

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (clearing also waits after a restore)
- **Enforced by:** nothing yet. Planned with the build ([PRD-020](../specs/PRD-020-storage-after-publishing.md)): database tests for every row of its outcome table, and a structure rule that only one module decides whether an original is available.

## Decision

A workspace can let Kronaut delete the original of a video some days after everything that uses it is published. The thumbnail, the post, its text and its links stay. A video without its original is **cleared**.

- **Off until someone turns it on.** Only an owner or admin does, in a signed-in session with recent authentication, for the whole workspace. They choose 1 to 365 days; 30 is filled in. No key or agent changes the setting.
- **Cleared is final.** Kronaut doesn't fetch a video back from a network and never says it can. Until then every member who may see the video can download it.
- **Only when nothing needs it.** The video was published at least once, and in every post that uses it, each destination is published or canceled. No draft, evergreen post or unfinished series uses it. The rule is checked again under a lock right before the original goes.
- **The wait is never cut short.** It starts when Kronaut sees that nothing needs the video any more, and starts again in full whenever something did in between: a draft, an evergreen mark, a series, a "Keep", another upload, the setting being off. Kronaut looks once a day, so the wait can be up to a day longer, never shorter. After any change of the setting, nothing is cleared for 24 hours.
- **A person can keep a video.** A kept one is never cleared.
- **With cold storage required, a confirmed copy is needed too** ([ADR-0125](0125-a-program-copies-published-posts-to-the-customers-disk.md)). The days alone are then never enough.
- **A cleared video can't be published again.** A post that uses one can be edited as a draft. Scheduling it, asking for approval and marking it evergreen are refused until someone adds the video again.
- **Videos only.** An image has no thumbnail of its own today, and it is small.
- **After a restore, clearing waits for a person.** A backup doesn't know which videos were marked "Keep" or whether clearing was turned off after it was made. So in every workspace it stops until an owner or admin confirms it, and then every wait starts again. Nothing is cleared while publishing is paused either.

## Why

Videos fill the disk, and every backup holds them again. After publishing, most are never opened in Kronaut again. A file that isn't there can't leak either.

Deleting can't be undone, so the rules for it have to be fixed here and not in a job's code.

## Rejected

- **Fetch the video back from the network when it is needed.** YouTube's [developer policies](https://developers.google.com/youtube/terms/developer-policies) forbid apps to download copies. TikTok's [video object](https://developers.tiktok.com/doc/tiktok-api-v2-video-object) has no address of the file. Instagram's [media reference](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media) leaves out `media_url` for videos with licensed audio. A post or account that was deleted has nothing left to fetch. All read on 2026-12-30.
- **On by default.** People would lose files they never decided to lose.
- **Delete right after publishing.** A person needs time to see a problem, and a reply may still be waiting.
- **A time limit that beats a missing copy.** An unplugged disk would cost the only copy.
- **Replace the original with a smaller one.** It saves less, and nobody could publish or archive the result.

## Consequences

- Backups made before the clearing still hold the original until they rotate out, about a month with the default settings.
- One destination that failed and that nobody retries or cancels keeps its video. The settings page lists what is held back and why.

## Revisit when

Images get thumbnails of their own, or customers ask to clear them too.
