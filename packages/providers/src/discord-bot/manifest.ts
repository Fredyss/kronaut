import type { ProviderManifest } from '@kronaut/core';
import {
  DISCORD_MESSAGE,
  type DiscordMessageSettings,
  discordMessageSettings,
} from '../_kit/discord/message-spec.ts';

export const DISCORD_BOT_SCOPES = ['bot'] as const;

export const discordBotManifest: ProviderManifest<DiscordMessageSettings> = {
  id: 'discord_bot',
  apiVersion: { version: 'v10' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'bot_token',
    refresh: 'none',
    warnLeadMs: 0,
    connectPicker: 'kronaut',
    scopes: DISCORD_BOT_SCOPES,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'discord client id',
    clientIdPattern: /^\d{17,20}$/,
    stdin: [
      { secret: 'client_secret', env: 'DISCORD_CLIENT_SECRET' },
      { secret: 'bot_token', env: 'DISCORD_BOT_TOKEN' },
    ],
  },
  postTypes: [DISCORD_MESSAGE],
  settings: discordMessageSettings,
  presetSettings: ['silent', 'pingEveryone'],
  cost: { model: 'free' },
  verify: { mode: 'list_recent_match', windowMs: 60 * 60 * 1000 },
  rateLimits: [],
  concurrency: 1,
  preview: 'short-feed',
  capabilities: { analytics: true, delete: false },
  egressHosts: ['discord.com'],
};
