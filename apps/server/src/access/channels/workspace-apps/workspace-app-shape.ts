import type { ProviderEntry } from '../../../base/providers/providers.ts';

export type AppShape = 'client_secret' | 'bot_token' | 'any';

export function takesBotToken(entry: ProviderEntry): boolean {
  return entry.manifest.auth.connect === 'chat';
}

export function takesWorkspaceApp(entry: ProviderEntry, shape: AppShape): boolean {
  if (entry.manifest.workspaceApps !== true) return false;
  return shape === 'any' || takesBotToken(entry) === (shape === 'bot_token');
}
