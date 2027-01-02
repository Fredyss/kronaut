import type { Keyring } from '@kronaut/credentials';
import type { HttpClient } from '@kronaut/egress';
import { openShortenerKey } from '../../infrastructure/credentials/shortener-key.ts';
import { createShortener, type Shortener } from '../../records/short-links/shortener.ts';
import type { StoredShortener } from './sealed.ts';

export interface OpenDeps {
  readonly keyring: Keyring;
  readonly http: HttpClient;
}

export function openShortener(
  deps: OpenDeps,
  workspaceId: string,
  stored: StoredShortener,
  signal?: AbortSignal,
): Shortener | null {
  const { id, provider, base_url: baseUrl, domain } = stored;
  try {
    const key = openShortenerKey(deps.keyring, { shortenerId: id, workspaceId, provider }, stored);
    return createShortener({ http: deps.http, config: { provider, baseUrl, domain, key }, signal });
  } catch {
    return null;
  }
}
