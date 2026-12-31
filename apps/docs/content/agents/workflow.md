# From an idea to a published post

What an agent does with Kronaut's tools, and where you come in.

Ask in plain words, for example:

> Draft a post for my Bluesky channel about our new opening hours and ask me to approve it for tomorrow at 9:00.

## 1. The agent looks around

`list_channels` shows where it can post and what each network takes. `get_brand_context` gives it your brands, signatures and templates.

To plan from what worked, it reads `get_analytics_summary`: the totals, each channel's numbers and the ten best posts of a range of days. Ask, for example:

> Which posts did best last month? Plan three more like them.

## 2. It writes a draft

`draft_campaign` makes one draft with a destination on each channel. For an image or a video, `add_media_from_url` first fetches it from an `https` link. A video can carry a `cover`: `{"mediaId": "…"}` for an image from the library, or `{"atMs": 3400}` for a moment of the video. A moment adds a picture to the library, so it needs a key that may upload media and has access to the whole workspace.

## 3. It checks its work

`validate_draft` says what a network would refuse. `preview_post` returns the text as it would go out, with your signature. Links are shown before Kronaut shortens them.

## 4. It asks you

`request_approval` sends you the post with the time it should go out. You get a notification.

## 5. You decide

Open the post, read it and select **Approve**, **Ask for changes** or **Reject**. [What an approval covers](/guides/approvals#what-an-approval-covers).

## 6. It schedules

The agent can't see your click. It reads the post with `get_publish_status`, and once the approval is there, it calls `schedule_approved_post`. If the draft changed after your approval, scheduling is refused and the agent has to ask again.

## 7. It reads the result

`get_publish_status` returns the state of each channel and the link to the published post. `get_post_metrics` returns the numbers once the network has them.

## Good habits for a prompt

- **Say which channels and what time zone.** The agent sees all the channels its key allows.
- **Give it links to media.** Through MCP it adds media only from a public `https` link. A program with files of its own uploads them [through the API](/api/media).
- **Ask for a preview** before it asks for your approval, so you both read the same text.
- **Let it wait.** When you approve hours later, ask the agent to check the post again.

## TikTok

An agent can draft a TikTok video and ask for approval. Who can watch it, comments and the ad disclosure are always chosen by the person who approves.
