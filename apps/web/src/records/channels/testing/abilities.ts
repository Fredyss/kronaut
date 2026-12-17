import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Channel, Connectables } from '../queries.ts';

export type Abilities = Pick<Channel, 'needsConsent' | 'insightsAvailable'> & {
  readonly connect: Connectables['connectPaths'][string];
};

// What the channel and provider lists send for each provider; a server test (channel-rules.test.ts) keeps it in step.
const ALL = JSON.parse(readFileSync(join(import.meta.dirname, 'abilities.json'), 'utf8')) as Record<
  string,
  Abilities
>;

export function abilitiesOf(provider: string): Abilities {
  return ALL[provider] ?? { connect: 'redirect', needsConsent: false, insightsAvailable: false };
}
