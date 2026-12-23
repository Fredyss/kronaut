import { manifests } from '@kronaut/providers/manifests';
import { limitsMarkdown, overviewMarkdown } from './limits.ts';
import { setupMarkdown } from './setup.ts';

export const NETWORKS = [
  { path: 'networks/instagram', name: 'Instagram', id: 'instagram' },
  { path: 'networks/facebook', name: 'Facebook Pages', id: 'facebook' },
  { path: 'networks/threads', name: 'Threads', id: 'threads' },
  { path: 'networks/x', name: 'X', id: 'x_com' },
  { path: 'networks/linkedin', name: 'LinkedIn', id: 'linkedin' },
  { path: 'networks/tiktok', name: 'TikTok', id: 'tiktok' },
  { path: 'networks/youtube', name: 'YouTube', id: 'youtube' },
  { path: 'networks/pinterest', name: 'Pinterest', id: 'pinterest' },
  { path: 'networks/bluesky', name: 'Bluesky', id: 'bluesky' },
  { path: 'networks/mastodon', name: 'Mastodon', id: 'mastodon' },
  { path: 'networks/discord', name: 'Discord', id: 'discord' },
  { path: 'networks/telegram', name: 'Telegram', id: 'telegram' },
] as const;

const DIRECTIVE = /^\{\{(networks|limits|setup)(?::([a-z_]+))?\}\}$/gm;

const LEFTOVER = /^\{\{.*$/m;

export function expandNetworks(markdown: string): string {
  const expanded = markdown.replace(DIRECTIVE, (_, kind: string, id: string | undefined) => {
    if (kind === 'networks') return overviewMarkdown(NETWORKS, manifests);
    const manifest = manifests.find((candidate) => candidate.id === id);
    if (manifest === undefined) throw new Error(`Unknown network ${id}.`);
    return kind === 'limits' ? limitsMarkdown(manifest) : setupMarkdown(manifest);
  });
  const [unknown] = expanded.match(LEFTOVER) ?? [];
  if (unknown !== undefined) throw new Error(`Unknown directive ${unknown}.`);
  return expanded;
}
