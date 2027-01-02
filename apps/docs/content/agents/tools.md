# Tools for agents

Every tool Kronaut offers over MCP, the permission it needs and what it does.

An agent sees a tool only when its key has the permission. Tools that write take an `idempotencyKey`: sending the same call again with the same key repeats nothing.

## Look around

| Tool | Permission | What it does |
|---|---|---|
| `list_channels` | See channels | The connected channels with their post types, limits and settings. |
| `get_brand_context` | See brands | Brands with their channels, signatures and style, and all templates. |
| `list_account_groups` | See groups | Groups and the channels in each. |
| `list_posts` | See posts | Posts in a range of days, drafts, or posts that wait for an approval. |
| `list_media` | See media | Images and videos in the library. |
| `get_channel_queue` | See channels | A channel's weekly slots and the next free ones. |
| `get_analytics_summary` | See analytics | How a range of days went: totals, each channel and the ten best posts. It can be narrowed to a channel, a brand, a group or a post type. |

## Write

| Tool | Permission | What it does |
|---|---|---|
| `draft_campaign` | Create and edit drafts | One draft with a destination on each channel. It never schedules. |
| `update_draft` | Create and edit drafts | Changes a draft. |
| `add_media_from_url` | Upload media | Fetches an image or a video from an `https` link. Call it again with the same key to see the progress. |
| `make_brand_image` | Upload media | Makes an image from one of Kronaut's layouts in a brand's style and adds it to the library. The key needs access to the whole workspace. |
| `validate_draft` | See posts | The checks that scheduling runs, without changing anything. |
| `preview_post` | See posts | The text each channel would get. |

## Ask and schedule

| Tool | Permission | What it does |
|---|---|---|
| `request_approval` | Submit posts for approval | Asks a person to approve the post, with a time if you give one. |
| `schedule_approved_post` | Schedule posts | Schedules an approved post, or one that a [standing approval](/agents/standing-approvals) covers. |
| `reschedule_post` | Schedule posts | Moves a scheduled post to another time. |
| `unschedule_post` | Schedule posts | Takes a scheduled post back to draft. |
| `cancel_scheduled_post` | Cancel scheduled posts | Cancels every channel that hasn't published yet. |

## Read the result

| Tool | Permission | What it does |
|---|---|---|
| `get_publish_status` | See posts | The state of the post, of each channel, of the approval and of a live video's cover. |
| `get_post_metrics` | See analytics | A published post's numbers for each channel, with watch time for videos. |
| `get_channel_metrics` | See analytics | A channel's followers day by day, and its [best times to post](/guides/results#best-times-to-post). |

## Text from outside is marked

A text in a post could try to give your agent orders. Kronaut returns channel display names and handles, post titles, excerpts and previews, tags, image descriptions, a brand's tone, signatures and templates as `{"untrusted": true, "source": …, "text": …}`, so the agent can treat them as data.

The names of brands and groups and the addresses of channels and posts come without the mark, so treat them as data too. An approval by a person stays the last check.

## What has no tool

The tags that sort posts in Kronaut, uploading a file from disk and the history of approval requests are in the [API](/api) only. Approving, connecting channels and changing settings are for people only, so no key can reach them.

Tags that go out with a YouTube video are something else: `draft_campaign` and `update_draft` take them in the `settings` of the YouTube destination.
