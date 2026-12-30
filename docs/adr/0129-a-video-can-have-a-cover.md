# ADR-0129: A video can have a cover, and a missing one never takes the video down

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Publishing pipeline
- **Amends:**
  - [ADR-0008](0008-write-ahead-public-send-marker.md): setting a cover on a live video isn't a public send, so an unclear answer to it may be tried again. Everything that posts keeps the old rule.
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): a video in the hash can also name its cover.
  - [ADR-0054](0054-video-pipeline.md): "covers aren't set" ends, one network at a time.
  - [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): the media a reviewer sees include the cover.
- **Enforced by:** nothing yet. Planned: a db test for every row of the table below; one that a changed cover voids an approval, and that a post without a cover keeps its hash; one that a cover counts as a use of its image; and one that no answer about a cover ever uploads the video again.

## Decision

A video in the main post can have a **cover**, the picture people see before they play it.

- **It is a moment of the video or an image from the library.** For a moment, Kronaut takes the picture out of the video when it is chosen, not when the post goes out. The result is a normal image in the library. The people who write, approve and review see the very picture that is published. Kronaut keeps the time beside it, for networks that take only a time.
- **It belongs to the video in the post,** like its alt text, not to the file in the library and not to a network's settings. Channels that need another cover get their own version of the content, as for any other difference.
- **Each network uses it or it doesn't.** Instagram reels and YouTube come first. The composer, the approval screen and the API say which of the post's channels show the cover. A network that takes none gets the video as today; that is no error. A cover that one of the chosen networks can't take is refused before the post is scheduled.
- **It is approved with the text.** The picture is part of the frozen content and its hash, so a changed cover needs a new approval, and an agent that changes it has written content. Whoever approves sees it, a client on a review link included. A post without a cover keeps the hash it has today.
- **Agents set it with the tools and routes they already use for drafts.** There is no new MCP tool and no new permission.
- **A post that a person publishes by hand** shows them the cover, and Kronaut doesn't set it.
- **The cover image is treated like any other image of the post.** While a post uses it, it can't be deleted. If it has the AI label, the post is sent with the network's AI label. If an agent wrote the words in it, the post counts as agent-written ([ADR-0105](0105-brand-style-and-ready-layouts.md)). A cold copy includes it ([ADR-0125](0125-a-program-copies-published-posts-to-the-customers-disk.md)).

**When the network takes the cover with the post,** as Instagram does, there is one outcome for both. If it refuses the picture, nothing goes live and the post fails like any other. Kronaut never leaves the cover out to get the post through.

**When the network takes it only afterwards,** as YouTube does, the video goes live first. Kronaut checks the picture's file before it sends the video, so a damaged file stops the post while nothing is public. After that, the video decides whether the post is published, and the cover has a result of its own beside it: waiting, set or not set. The post is published, with its link and its events, as soon as the video is live, whatever happens to the cover. Kronaut never uploads the video again, takes it down or hides it because of a cover. If it is unclear at first whether the video went out, the cover starts once Kronaut has found the video itself.

| After the video is live | The cover |
|---|---|
| The network accepts it | is set |
| The network is still processing the video, is busy, has a used-up quota or can't be reached | is tried again |
| The answer leaves it unclear whether it was set | is tried again: the same picture only replaces itself |
| The channel is disconnected or needs a new sign-in | is tried again, and goes out if the channel is back in time |
| Publishing is paused, a restore holds it back, the workspace is closed or the server is down | waits, and is tried afterwards if there is time left |
| 24 hours have passed since Kronaut knew that the video is live | is not set, and nothing tries again |
| The network refuses it for good: the channel may not set covers, the picture is refused, or the video is gone | is not set, at once |
| The standing approval, the key or the person it goes out under is gone, in the cases where a waiting part would stop ([ADR-0104](0104-replies-and-comments-can-wait.md)) | is not set |
| The post is deleted in Kronaut | is dropped, and nobody is told |

**When a cover isn't set,** the post stays published and says so, with the reason and a link to the video on the network, where a person can set the picture by hand. The people who hear about a failed post are told, in words that say the video is live. Kronaut has no button to try again. After a restore this can be wrong in one direction: the backup may not know that the cover was already set. So the message asks the person to look.

**With signed publishing ([ADR-0096](0096-signed-publishing.md)),** the signed hash holds the cover, and the broker sends exactly that picture to exactly the video it uploaded.

## Why

A cover decides whether people press play, and today the network picks it. It is a one-way door because it changes what an approval covers and what a published post does: for the first time, Kronaut changes something on the network after the post is live.

YouTube's API can't take the picture with the upload ([thumbnails.set](https://developers.google.com/youtube/v3/docs/thumbnails/set)). It allows it only for channels with a verified phone number ([features](https://support.google.com/youtube/answer/9890437)), and for a Short only once processing has finished. So a live video without its cover will happen, and it needs a rule. All read on 2026-12-30.

## Rejected

- **Upload as private, set the cover, then make it public.** The video would never be seen without its cover. But a failure in between leaves a post that isn't out at its planned time because of a picture, and publishing would take two steps that can each end unclear.
- **Count the post as failed when the cover fails.** People would publish it again, and the video would be out twice.
- **Say nothing when the cover fails.** An approved picture would be missing and nobody would know.
- **Keep only the time and take the picture when the post goes out.** Approval would cover a number instead of a picture.
- **A cover in each network's settings.** The same picture would have to be chosen once for each channel, and reviewers don't see settings.
- **Try for longer than 24 hours.** A day covers a used-up daily quota. After that, a person may have set another picture by hand, and Kronaut would replace it.

## Consequences

- For up to 24 hours, a try can replace a picture somebody set by hand on YouTube in the meantime.
- For a short while after a YouTube video goes live, people may see the frame YouTube picked.
- Each moment that is chosen adds an image to the workspace's storage.
- The build needs a migration for the cover of a video in a post and for the result of a cover set afterwards.
- The AI label on YouTube and Instagram describes the whole post, so an AI cover on a filmed video labels the video too.

## Revisit when

A network offers to take the cover with the upload, or people often ask for a way to try again.
