import type { Actor, Database } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { HttpKeys } from '../../base/http/pipeline/kernel.ts';
import type { ProviderEntry, ProviderRegistry } from '../../base/providers/providers.ts';
import type { OnBrandMoved } from './brand.ts';

export interface ChannelRouteDeps {
  readonly db: Database;
  readonly keys: Pick<HttpKeys, 'session'>;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
  readonly onBrandMoved: OnBrandMoved;
  clock(): Temporal.Instant;
}

export const SYSTEM: Actor = { kind: 'system' };
export const PROVIDER_ID = /^[a-z0-9_]{2,32}$/;

export function oauthEntry(providers: ProviderRegistry, id: string): ProviderEntry | undefined {
  const entry = providers.get(id);
  return entry?.manifest.auth.connect === 'redirect' ? entry : undefined;
}

// A person can name any server, so each one gets an address of its own. A server that passes the person on to another
// one can't change where that one sends them back (ADR-0114).
export function redirectUri(
  { publicBaseUrl }: Pick<ChannelRouteDeps, 'publicBaseUrl'>,
  provider: string,
  instanceHost: string | null,
): string {
  const server = instanceHost === null ? '' : `/${instanceHost}`;
  return new URL(`/v1/oauth/${provider}/callback${server}`, publicBaseUrl).toString();
}
