import type { Actor, Database } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { HttpKeys } from '../../base/http/pipeline/kernel.ts';
import type { ProviderEntry, ProviderRegistry } from '../../base/providers/providers.ts';

export interface ChannelRouteDeps {
  readonly db: Database;
  readonly keys: Pick<HttpKeys, 'session'>;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
  clock(): Temporal.Instant;
}

export const SYSTEM: Actor = { kind: 'system' };
export const PROVIDER_ID = /^[a-z0-9_]{2,32}$/;

export function oauthEntry(providers: ProviderRegistry, id: string): ProviderEntry | undefined {
  const entry = providers.get(id);
  return entry?.manifest.auth.connect === 'redirect' ? entry : undefined;
}

export function redirectUri(
  { publicBaseUrl }: Pick<ChannelRouteDeps, 'publicBaseUrl'>,
  provider: string,
): string {
  return new URL(`/v1/oauth/${provider}/callback`, publicBaseUrl).toString();
}
