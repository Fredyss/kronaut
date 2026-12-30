# ADR-0123: A workspace can have the originals of published videos deleted

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Tenancy & data
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (clearing also waits after a restore), [ADR-0054](0054-video-pipeline.md) (an upload that already is a converted video of the workspace isn't converted again), [ADR-0056](0056-least-privilege-global-tables-third-revision.md) (`sweep_media_gc` also returns cleared videos; `sweep_workspaces` also drives jobs that change stored files)
- **Enforced by:** nothing yet. Planned with the build ([PRD-020](../specs/PRD-020-storage-after-publishing.md)): database tests for every row of its outcome table, and a structure rule that only one module decides whether an original is available.

## Decision

A workspace can let Kronaut delete the original of a video some days after everything that uses it is published. The thumbnail, the post, its text and its links stay. A video without its original is **cleared**.

- **Off until someone turns it on.** Only an owner or admin does, in a signed-in session with recent authentication, for the whole workspace. They choose 1 to 365 days; 30 is filled in. No key or agent changes the setting.
- **Cleared is final.** Kronaut doesn't fetch a video back from a network and never says it can. Until then every member who may see the video can download it. Uploading that file again brings the same video back: an upload that already is the converted file of a video in the workspace isn't converted a second time, because that would make another video of it.
- **Only when nothing needs it.** This very video went out at least once; that another video of the same post did isn't enough. In every post that uses it, each destination is published or canceled. A deleted post needs no video any more, whatever its channels or its evergreen mark say, but that the video went out in it still counts until the post is erased for good. No draft, evergreen post or unfinished series uses it, and its thumbnail can be read.
- **Decided under a lock.** The rule is checked again right before the original goes, and whatever can still hold the video back, the setting, a withdrawn copy and a workspace export included, takes the same lock. What takes none is asked again before each video, such as a pause of the whole instance or a broken thumbnail, or can only keep a file longer, such as the erasing of a deleted post. Nothing is cleared while a workspace export is under way; the wait goes on.
- **The wait is never cut short.** It starts when Kronaut sees that nothing needs the video any more, and starts again in full whenever something needed it in between, however briefly, clearing was off, or the workspace was closed. Kronaut looks once a day, so the wait can be up to a day longer, never shorter. Days on which it couldn't look, because the server was off or publishing was paused, don't count. After any change of the setting, nothing is cleared for 24 hours.
- **A person can keep a video.** A kept one is never cleared.
- **With cold storage required, a confirmed copy is needed too** ([ADR-0125](0125-a-program-copies-published-posts-to-the-customers-disk.md)). The days alone are then never enough.
- **A cleared video can't be published again.** A post that uses one can be edited as a draft. Scheduling it, asking for approval and marking it evergreen are refused until someone adds the video again.
- **A deleted video is cleaned up whether it was cleared or not.** ADR-0056 limits `sweep_media_gc` to deleted media whose original is still there. From now on it returns every media asset deleted over 30 days ago, so a cleared video's row and thumbnail go too. It still returns ids only.
- **The jobs that look after stored files walk `sweep_workspaces`,** which ADR-0056 keeps for work in the database alone. Each of them checks itself that publishing isn't paused before it removes a file.
- **Videos only.** An image has no thumbnail of its own today, and it is small.
- **After a restore, clearing waits for a person.** A backup doesn't know which videos were marked "Keep", whether clearing was turned off, or which copies were withdrawn after it was made. So in every workspace it stops until an owner or admin confirms it, and then every wait starts again. Copies from before the restore count again only once a person says so for the key that made them. Where the file of a cleared video is there again, the file counts and not the mark, because an upload can be newer than the backup. Nothing is cleared while publishing is paused either.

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

- Backups made before the clearing still hold the original until they rotate out, about 5 weeks with the default settings.
- A video that was planned but never went out is never cleared, for example when its channel was canceled.
- One destination that failed and that nobody retries or cancels keeps its video. The settings page lists what is held back and why.

## Revisit when

Images get thumbnails of their own, or customers ask to clear them too.
