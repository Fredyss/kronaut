# How Kronaut works

The few words that explain the rest: workspace, channel, post, destination and approval.

## Workspace

The space one team works in, with its own channels, posts, members and settings. Nothing is shared between workspaces. An agency uses one workspace with a [brand](/guides/channels#group-channels-by-brand) for each client.

## Channel

One connected account, Page or server channel on a network. You connect it once, and Kronaut keeps its access encrypted. Agents and API keys never see it.

## Post and destination

You write a post once and send it to one or more channels. Each channel is a **destination** with its own text if you want one, its own time in the queue and its own result. One destination can be published while another one fails.

| State | What it means |
|---|---|
| Draft | Nothing is scheduled. |
| Scheduled | It goes out at its time. |
| Publishing, Waiting to retry, Checking | Kronaut is working on it. |
| Live, next part to come | The post is live, and a reply or comment waits for its time. |
| Published | It's live, with a link to it when the network gives one. |
| Not confirmed | The network's answer was lost, and checking couldn't settle it. Look at the network, then mark it as published or send it again. |
| Failed, Blocked | It didn't go out, or a reply or comment after it didn't. The reason is on the post. |
| Canceled | Someone took it back, or canceled the rest of a live post. |

## Approval

A person's decision that a post may go out as it is. It covers the exact text, media, channels and time that person saw. [More about approvals](/guides/approvals).

## API key and agent

An API key lets a program act for you in one workspace, with only the permissions you tick. An **agent** is a program that uses such a key, or signs in, and works through [MCP](/agents/connect) or the [API](/api). A post an agent wrote or changed always needs a person's approval, even after a person rewrites it. The one exception is a [standing approval](/agents/standing-approvals) you grant ahead of time.

## Time zones

You plan in local time. Kronaut stores the local time together with its time zone, so a post planned for 9:00 goes out at 9:00 also after the clocks change.
