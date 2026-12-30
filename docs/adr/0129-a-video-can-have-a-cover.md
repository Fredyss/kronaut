# ADR-0129: A video can have a cover, and a missing one never takes the video down

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Publishing pipeline
- **Amends:**
  - [ADR-0008](0008-write-ahead-public-send-marker.md): setting a cover on a live video is a public step, but the only one that may be tried again after an unclear answer, because it adds nothing new. Everything that posts keeps the old rule.
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): a video in the hash can also name its cover: the picture's SHA-256, its AI label and, for a moment, the time in whole milliseconds.
  - [ADR-0020](0020-restore-quarantine-and-instance-fencing.md): after a restore, no cover is set on a video that is already live, also not after the release.
  - [ADR-0054](0054-video-pipeline.md): "covers aren't set" ends, one network at a time.
  - [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): the media a reviewer sees include the cover.
  - [ADR-0095](0095-credential-broker.md): the broker may set the same cover on the same video again when an answer was unclear.
  - [ADR-0096](0096-signed-publishing.md): the sign-off of the video also covers setting its cover, until 24 hours after the video was sent, and a cancel doesn't withdraw it for the cover of a video that is out or being sent.
- **Enforced by:** nothing yet. Planned: a db test for every row of the table below; one that a changed cover voids an approval, and that a post without a cover keeps its hash; one that a cover counts as a use of its image; and one that no answer about a cover ever uploads the video again.

## Decision

A video in the main post can have a **cover**, the picture people see before they play it.

- **It is a moment of the video or an image from the library.** For a moment, Kronaut takes the picture out of the video when it is chosen, not when the post goes out. The result is a normal image in the library. The people who write, approve and review see that picture, not a time in a video. Kronaut keeps the time beside it, for networks that take only a time. Nobody can type or change that time apart from the picture.
- **It belongs to the video in the post,** like its alt text, not to the file in the library and not to a network's settings. Channels that need another cover get their own version of the content, as for any other difference.
- **Each network uses it or it doesn't.** Instagram reels and YouTube come first. The composer, the approval screen and the API say which of the post's channels show the cover. Where a network cuts the picture, as Instagram and YouTube Shorts do, the preview, the approval screen and the client's review page show the part that stays. A network that takes none gets the video as today; that is no error. A cover that one of the chosen networks can't take is refused before the post is scheduled. TikTok keeps its own setting for a moment, and the cover isn't sent there, until TikTok gets its turn.
- **It is approved with the text.** The picture, its AI label and the time are part of the frozen content and its hash, so a changed cover needs a new approval, and an agent that changes it has written content. As with alt text, that holds for every channel that uses this version of the content, also one that doesn't show the cover. Whoever approves sees it, a client on a review link included. A post without a cover keeps the hash it has today.
- **Agents set it with the tools they already use for drafts.** There is no new MCP tool and no new permission. Whoever may write the draft may choose an image as its cover. Choosing a moment adds an image to the library, so it also needs the right to do that (`media:write`, for the whole workspace).
- **A post that a person publishes by hand** shows them the cover. Kronaut doesn't set it, so that post has no result for a cover and nobody is told anything about one.
- **The cover image is treated like any other image of the post.** While a post uses it, it can't be deleted. If it has the AI label, a channel that uses the cover sends the post with the network's AI label; a channel that doesn't use it isn't affected. A picture taken out of a video carries the video's AI label, as a brand image carries that of its photo. If an agent wrote the words in it, the post counts as agent-written ([ADR-0105](0105-brand-style-and-ready-layouts.md)). A cold copy includes it ([ADR-0125](0125-a-program-copies-published-posts-to-the-customers-disk.md)).

**When the network takes the cover with the post,** as Instagram does, there is one outcome for both. If it refuses the picture, nothing goes live and the post fails like any other. Kronaut never leaves the cover out to get the post through.

**When the network takes it only afterwards,** as YouTube does, the video goes live first. Kronaut checks the picture's file before it sends the video, so a damaged file stops the post while nothing is public. After that, the video decides whether the post is published, and the cover has a result of its own beside it: waiting, set, not set, unclear or stopped. The cover never delays the post, its link or its events; replies and a first comment still do ([ADR-0104](0104-replies-and-comments-can-wait.md)). Kronaut never uploads the video again, takes it down or hides it because of a cover. If it is unclear at first whether the video went out, the cover starts once Kronaut has found the video itself.

**When and how often.** Kronaut first asks the network whether it has finished processing the video, and sends the picture only then. If the network no longer tells how the processing went, Kronaut goes by whether the network says that the video itself is ready. YouTube may otherwise accept the picture for a Short and drop it without an error, and it doesn't say which video is a Short. Kronaut sends the picture at most 10 times, with waits that grow, because each try uses up a quota that all workspaces of a server share. The 24 hours count from the moment the video was sent, so a video that is found late gets no extra time. Before each try, the broker makes the same checks as before any public step, except that a cancel of the post doesn't stop the cover.

While it waits, the post shows that, with the reason of the last try. A person who may schedule the post can stop it, for example because they set a picture by hand. A call that is already under way finishes, and its answer counts.

| After the video is live | The cover |
|---|---|
| The network accepts it, after it finished processing the video | is set |
| The network is still processing the video, is busy, has a used-up quota or can't be reached | waits and is tried again |
| The answer leaves it unclear whether it was set | is tried again: the same picture only replaces itself |
| A person stops it | is stopped, and nobody is told |
| Someone cancels the post's other channels, or the replies or first comment that still wait, also while the video was being sent | goes on: the video is out, and the cover belongs to it |
| The channel is disconnected, switched off or needs a new sign-in, or the network app is refused or switched off | waits, and is tried again if that is solved in time |
| Publishing is paused or the server is down | waits, and is tried afterwards if there is time left |
| A restore finds it waiting, or finds the video only afterwards | is unclear, and nothing sends it: the backup doesn't know whether it was set, stopped or replaced by hand |
| 24 hours have passed since the video was sent, or the tries are used up | is not set, and nothing tries again |
| The network refuses it for good: the channel may not set covers or the picture is refused | is not set, at once |
| The network couldn't process the video, rejected it, or the video is gone | is not set, at once |
| The picture's file is missing or damaged by then | is not set, at once |
| Kronaut sent the video, never found it, and a person marked the post as published | is not set, and the post says so |
| The workspace is closed, or a right ends or the approval rules get stricter in a way that stops a waiting part (ADR-0104) | is not set, from the same moment on, also if that is undone |
| The post is deleted in Kronaut | is dropped, and nobody is told |

If an earlier answer was unclear, "not set" becomes unclear. Two rows stay "not set", because there the network itself has answered: it refused the cover for good, or the video is gone, rejected or couldn't be processed. A stopped cover stays stopped; the calendar doesn't mark it, and the post says if an answer was unclear.

**When a cover isn't set or is unclear,** the post stays published and says so, with the reason. The people who hear about a failed post are told:

- **Not set:** the video is live without its cover, and a link leads to the video, where a person can set the picture by hand.
- **Unclear:** the cover may be there, please look.
- **The video is gone, or the network rejected it or couldn't process it:** the message says that, and not that the video is live.
- There is no link where Kronaut doesn't know one, as for an unclear post that a person marked as published. That message says only that Kronaut couldn't set the cover.

The calendar marks the post too. There is no new webhook event; the API and `get_publish_status` give the result of the cover. Kronaut has no button to try again.

**With signed publishing ([ADR-0096](0096-signed-publishing.md)),** the signed hash holds the cover, and the video's sign-off is enough for it. That holds for a standing sign-off too: its window is checked against the post's planned time, as for a waiting part (ADR-0104), so a window that ends in the meantime doesn't stop the cover. A cancel withdraws the sign-off for everything that isn't sent yet, but not for the cover of a video that is out or being sent. Stopping the cover, deleting the post, or a right or approval rule that stops the cover in the table above does end it for the cover. The broker sets only that picture, only on the video its own record names, and counts the 24 hours by its own clock. Where a network fetches the picture from a link, as Instagram does, the limit that ADR-0096 names for such files holds here too.

## Why

A cover decides whether people press play, and today the network picks it almost everywhere. It is a one-way door because it changes what an approval covers and what a published post does: for the first time, Kronaut changes something on the network after the post is live.

YouTube's API can't take the picture with the upload ([thumbnails.set](https://developers.google.com/youtube/v3/docs/thumbnails/set)). It allows it only for channels with a verified phone number ([features](https://support.google.com/youtube/answer/9890437)), and a Short may not get it before processing has finished. So a live video without its cover will happen, and it needs a rule. All read on 2026-12-30.

## Rejected

- **Upload as private, set the cover, then make it public.** The video would never be seen without its cover. But a failure in between leaves a post that isn't out at its planned time because of a picture, and publishing would take two steps that can each end unclear.
- **Count the post as failed when the cover fails.** People would publish it again, and the video would be out twice.
- **Show it as published without a mark.** [ADR-0055](0055-reply-chains-and-first-comment.md) rejected "published with a warning" for a missing reply, because part of the text is missing then. Here all of the content is out and only its picture is missing, so published is true, but the post and the calendar still say what is missing.
- **Say nothing when the cover fails.** An approved picture would be missing and nobody would know.
- **Keep only the time and take the picture when the post goes out.** Approval would cover a number instead of a picture.
- **A cover in each network's settings.** The same picture would have to be chosen once for each channel, and reviewers don't see settings.
- **Try for longer than 24 hours.** A day covers the daily quota of the API. YouTube also limits the thumbnails of each channel, and a channel over that limit may need longer; its cover then ends as not set, on purpose. After a day, a person may have set another picture by hand, and Kronaut would replace it.

## Consequences

- For up to 24 hours, a try can replace a picture somebody set by hand on YouTube, unless they stop the cover in Kronaut.
- For a short while after a YouTube video goes live, people may see the frame YouTube picked.
- Each moment that is chosen adds an image to the workspace's storage.
- The build changes the rule in `CLAUDE.md` and the pipeline chapter that no public step is tried again after an unclear answer: it names this one exception.
- The build needs a migration for the cover of a video in a post and for the result of a cover set afterwards.
- The AI label of a network describes the whole post, so an AI cover on a filmed video labels the video too.

## Revisit when

A network offers to take the cover with the upload, or people often ask for a way to try again.
