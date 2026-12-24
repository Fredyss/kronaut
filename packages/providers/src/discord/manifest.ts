import type { ProviderManifest } from '@kronaut/core';
import {
  DISCORD_MESSAGE,
  type DiscordMessageSettings,
  discordMessageSettings,
} from '../_kit/discord/message-spec.ts';

export const DISCORD_SCOPES = ['webhook.incoming', 'guilds'] as const;

export const discordManifest: ProviderManifest<DiscordMessageSettings> = {
  id: 'discord',
  apiVersion: { version: 'v10' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'none',
    warnLeadMs: 0,
    scopes: DISCORD_SCOPES,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'discord client id',
    clientIdPattern: /^\d{17,20}$/,
    stdin: [{ secret: 'client_secret', env: 'DISCORD_CLIENT_SECRET' }],
  },
  postTypes: [DISCORD_MESSAGE],
  settings: discordMessageSettings,
  presetSettings: ['silent', 'pingEveryone'],
  cost: { model: 'free' },
  verify: { mode: 'none', windowMs: 0 },
  rateLimits: [],
  concurrency: 1,
  preview: 'short-feed',
  capabilities: { analytics: true, delete: false },
  egressHosts: ['discord.com'],
};
