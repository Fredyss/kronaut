import type { ProviderManifest } from '@kronaut/core';
import { signingKeyReady } from '../../access/channels/ready/ready-providers.ts';
import { metaCallbackUrls } from '../../base/providers/meta-callbacks.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import {
  registerCommandLine,
  removeCommandLine,
  replaceSecretCommandLine,
} from '../../base/providers/registration.ts';
import type { InstanceAppState } from './provider-app-state.ts';

export interface ProviderAppSources {
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
}

function registersCallback(manifest: ProviderManifest): boolean {
  return manifest.registration.kind !== 'metadata_url';
}

function lifecycleUrls(provider: string, publicBaseUrl: string) {
  const urls = metaCallbackUrls(provider, publicBaseUrl);
  return { deauthorizeUrl: urls?.deauthorizeUrl ?? null, deletionUrl: urls?.deletionUrl ?? null };
}

export function providerEntries(
  { providers, publicBaseUrl }: ProviderAppSources,
  states: ReadonlyMap<string, InstanceAppState>,
) {
  const manifests = providers
    .list()
    .map((entry) => entry.manifest)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return manifests.flatMap((manifest) => {
    const command = registerCommandLine(manifest.id);
    if (command === null) return [];
    const state = states.get(manifest.id);
    return [
      {
        provider: manifest.id,
        instanceApp: state?.status ?? ('none' as const),
        signingKeyReady: state === undefined || signingKeyReady(manifest, state.key),
        workspaceApps: manifest.workspaceApps === true,
        callbackUrl: registersCallback(manifest)
          ? new URL(`/v1/oauth/${manifest.id}/callback`, publicBaseUrl).toString()
          : null,
        ...lifecycleUrls(manifest.id, publicBaseUrl),
        scopes: manifest.auth.scopes === undefined ? null : [...manifest.auth.scopes],
        setupCaveats: [...(manifest.setupCaveats ?? [])],
        command,
        replaceSecretCommand: replaceSecretCommandLine(manifest.id),
        removeCommand: removeCommandLine(manifest.id),
      },
    ];
  });
}
