import { type Connectables, connectsByChat } from './queries.ts';

export interface NetworkSetup {
  readonly guides: 'here' | 'docs' | 'none';
  readonly ownApps: ReadonlySet<string>;
  readonly liveOwnApps: ReadonlySet<string>;
}

export type SetupPlace = 'guide' | 'bot' | 'own-app' | 'check-own-app';

export function setupPlace(
  provider: string,
  connectables: Pick<Connectables, 'connectPaths'>,
  { guides, ownApps, liveOwnApps }: NetworkSetup,
): SetupPlace | null {
  if (!Object.hasOwn(connectables.connectPaths, provider)) return null;
  if (connectsByChat(connectables, provider)) return 'bot';
  if (liveOwnApps.has(provider)) return 'check-own-app';
  if (guides === 'here') return 'guide';
  return ownApps.has(provider) ? 'own-app' : null;
}
