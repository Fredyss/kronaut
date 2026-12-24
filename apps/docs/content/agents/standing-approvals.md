# Let a trusted agent post on its own

A standing approval lets one API key schedule posts on one channel without asking each time.

By default every post an agent writes waits for a person. Once you trust an agent, you can approve ahead of time, inside limits you set.

## Grant one

1. Open **Settings → API keys** and find the key.
2. Select **Grant standing approval**.
3. Choose the **Channel**, the day it **Ends** (at most 90 days ahead) and the **Daily cap** (1 to 20 posts).
4. Select **Grant**.

You need the right to approve on that channel. When your own key gets it, the rules of the channel also have to let requesters approve their own posts.

## What it covers

- Posts that this key wrote itself, on this channel, inside the window and under the daily cap. A post for several channels needs one on each of them.
- The posts are scheduled for a time. The agent can't use it to publish at once or to repeat a post.

**It doesn't look at the content.** Whatever the agent writes goes out, so start with one channel and a low cap.

## What it never covers

- a post that another key wrote or changed; a person may edit it
- a post with an approval request that is still open
- TikTok
- an app that signs in without a key
- a channel whose rules ask for more than one approval

## Take it back

**Revoke** it on the same page or on the post. Every post still scheduled under it goes back to draft at once. If a part of a thread is already live, the rest is blocked instead. The same happens when you revoke the key.

After the server is restored from a backup, a standing approval is paused, and so is its key. An owner or admin who may approve on the channel confirms both on **Settings → API keys**, the key first. Until then nothing goes out under it.

You get a notification each time the approval is used, and when a post loses it.
