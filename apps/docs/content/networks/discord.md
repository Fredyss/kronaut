# Discord

Publish messages with files to channels of a Discord server.

There are two ways, and you can use both:

- **Discord** posts through a webhook. You pick a server and a text channel in Discord's window. No bot is needed.
- **Discord (bot)** posts as one bot. You add the bot to a server, then tick the channels it should post to.

## What you can post

{{limits:discord}}

All files of one message can have 25 MiB together. Forum and media channels aren't supported.

**Send without notifications** posts quietly. **Allow @everyone and @here** has to be ticked for such a mention to ring.

## Good to know

- **Disconnecting a webhook channel** also deletes the webhook in Discord.
- **Disconnecting a bot channel** leaves the bot in the server. A server admin removes it under **Server Settings → Integrations**.
- **A lost answer:** the bot can read the channel and check whether the message went out. A webhook can't, so look at the channel before you send it again.

## Set up Discord

{{setup:discord}}

## Set up Discord (bot)

{{setup:discord_bot}}
