# Import, feeds and short links

Bring in many posts at once, turn a blog into posts, and shorten links.

## Import a CSV file

In the **Calendar**, select **Import CSV**. Each row becomes one post.

| Column | What goes in it |
|---|---|
| `text` | the text of the post; the only required column |
| `channels` | channel handles, separated by commas or spaces; when empty, the **Default channels** you pick |
| `date` | `2026-12-31` or `31.12.2026` |
| `time` | `9:30` or `09:30` |
| `media` | up to 10 `https` links to images, or one to a video, separated by spaces or a vertical bar |

A row without a date and a time takes the next free slot of each channel's queue. Kronaut checks the whole file before it imports anything and names the line of each problem. A file can hold up to 500 posts. **Download example CSV** gives you a file to start from.

If your workspace needs approvals, the imported posts are sent for approval. Those without a date and a time get no queue slot then. After the approval, open each one and pick a time under **Schedule**; mind that **Publish now** is selected first.

## Turn a feed into posts

Under **Settings → Feeds**, add the address of an RSS or Atom feed, for example your blog's. Each new item becomes a post on the channels you pick.

- **Add to queue** gives every item the next free slot. **Save as draft** leaves it for you to finish.
- **Post text** can use `{title}`, `{link}` and `{summary}`.
- An item with an image takes the image along where the network accepts it.
- Items that were in the feed when you added it are not posted.

A Pinterest channel can only be in a feed that saves drafts. TikTok and YouTube channels can't be in a feed, because they take only video.

## Shorten links

Under **Settings → Short links**, connect your account at Dub or Kutt. Then turn on **Shorten links** on the **Channels** page for each channel that should use it. Kronaut makes one short link per channel and adds UTM tags, so you can tell the clicks apart. If the service can't be reached, the post goes out with the original link.

Once the post is out, its page shows the clicks on each short link and when they were counted. The number comes from Dub or Kutt, so it can include bots. Clients don't see it.
