import { m } from '../locale/i18n.ts';

export interface ProviderUi {
  name(): string;
  readonly badge: string;
  readonly chat?: boolean;
  readonly followers?: boolean;
  readonly insights?: boolean;
  readonly googleGrant?: boolean;
  readonly removesWebhook?: boolean;
  readonly botStays?: boolean;
  readonly botAdmin?: boolean;
  readonly consent?: true;
}

const DISCORD: Omit<ProviderUi, 'name'> = {
  badge: 'bg-indigo-600',
  followers: false,
};

const PROVIDERS: Readonly<Record<string, ProviderUi>> = {
  bluesky: {
    name: () => m.provider_bluesky(),
    badge: 'bg-sky-600',
    followers: true,
  },
  discord: { ...DISCORD, name: () => m.provider_discord(), removesWebhook: true },
  discord_bot: { ...DISCORD, name: () => m.provider_discord_bot(), botStays: true },
  facebook: {
    name: () => m.provider_facebook(),
    badge: 'bg-blue-600',
    insights: true,
  },
  instagram: {
    name: () => m.provider_instagram(),
    badge: 'bg-rose-600',
    followers: true,
    insights: true,
  },
  linkedin: {
    name: () => m.provider_linkedin(),
    badge: 'bg-sky-700',
  },
  mastodon: {
    name: () => m.provider_mastodon(),
    badge: 'bg-violet-600',
    followers: true,
  },
  pinterest: {
    name: () => m.provider_pinterest(),
    badge: 'bg-red-700',
  },
  threads: {
    name: () => m.provider_threads(),
    badge: 'bg-foreground',
    followers: true,
    insights: true,
  },
  telegram: {
    name: () => m.provider_telegram(),
    badge: 'bg-sky-500',
    chat: true,
    botAdmin: true,
  },
  tiktok: {
    name: () => m.provider_tiktok(),
    badge: 'bg-foreground',
    consent: true,
  },
  x_com: {
    name: () => m.provider_x_com(),
    badge: 'bg-foreground',
  },
  youtube: {
    name: () => m.provider_youtube(),
    badge: 'bg-red-600',
    followers: true,
    googleGrant: true,
  },
};

export function knownProviders(): readonly string[] {
  return Object.keys(PROVIDERS);
}

export function providerUi(id: string): ProviderUi {
  const known = Object.hasOwn(PROVIDERS, id) ? PROVIDERS[id] : undefined;
  return known ?? { name: () => id, badge: 'bg-muted-foreground' };
}
