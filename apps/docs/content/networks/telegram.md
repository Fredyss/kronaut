# Telegram

Publish messages, photos, videos and albums to a Telegram channel through your own bot.

## What you can post

{{limits:telegram}}

Through the API, an album can mix photos and videos. Groups and private chats aren't supported, only channels.

## Set it up

Each workspace uses its own bot, so there is nothing to register on the server. An owner or admin does this once:

1. In Telegram, open **@BotFather**, send `/newbot` and follow the steps.
2. In Kronaut, open **Settings → Own apps**, paste the bot's token and select **Save bot**.

Then for each channel:

1. In the Telegram channel, add the bot as an administrator with the right to post messages.
2. In Kronaut, open **Channels → Add channel → Telegram** and enter the channel's `@username`.

Anyone with the bot's token can post as the bot, so treat it like a password.

## Good to know

- **A lost answer needs your eyes.** Kronaut can't read a Telegram channel back, so look at it before you send a **Not confirmed** post again.
- **No numbers.** Telegram doesn't give them to bots.
- **Disconnecting** only makes Kronaut forget the channel. To stop the bot, remove it from the channel's administrators.
