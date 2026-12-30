import type { RefreshKind } from '@kronaut/core';
import type { ProviderEntry } from './providers.ts';

// How long before its end an access token is renewed.
export const ACCESS_LEAD_MS = 15 * 60_000;

const BY_REFRESH_TOKEN: Readonly<Record<RefreshKind, boolean>> = {
  none: false,
  self_refresh: false,
  reusable: true,
  rotating: true,
  single_use: true,
};

export function limitedByRefreshToken(kind: RefreshKind): boolean {
  return BY_REFRESH_TOKEN[kind];
}

export function canRefresh(entry: ProviderEntry | undefined): entry is ProviderEntry {
  return (
    entry !== undefined &&
    entry.manifest.auth.refresh !== 'none' &&
    entry.runtime.refresh !== undefined
  );
}
