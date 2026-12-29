interface DeveloperSite {
  readonly name: string;
  readonly url: string;
}

const META: DeveloperSite = {
  name: 'Meta for Developers',
  url: 'https://developers.facebook.com/apps',
};
const DISCORD: DeveloperSite = {
  name: 'Discord Developer Portal',
  url: 'https://discord.com/developers/applications',
};

const SITES: ReadonlyMap<string, DeveloperSite> = new Map([
  ['facebook', META],
  ['instagram', META],
  ['threads', META],
  ['discord', DISCORD],
  ['discord_bot', DISCORD],
  ['linkedin', { name: 'LinkedIn Developers', url: 'https://www.linkedin.com/developers/apps' }],
  ['pinterest', { name: 'Pinterest Developers', url: 'https://developers.pinterest.com/apps/' }],
  ['tiktok', { name: 'TikTok for Developers', url: 'https://developers.tiktok.com/apps' }],
  ['x_com', { name: 'X Developer Console', url: 'https://console.x.com' }],
  ['youtube', { name: 'Google Cloud Console', url: 'https://console.cloud.google.com/' }],
]);

export function developerSite(provider: string): DeveloperSite | undefined {
  return SITES.get(provider);
}
