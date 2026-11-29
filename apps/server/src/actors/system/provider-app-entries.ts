import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { registerCommandLine } from '../../base/providers/registration.ts';
import type { InstanceAppStatus } from './provider-app-state.ts';

export interface ProviderAppSources {
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
}

export function providerEntries(
  { providers, publicBaseUrl }: ProviderAppSources,
  statuses: ReadonlyMap<string, InstanceAppStatus>,
) {
  const manifests = providers
    .list()
    .map((entry) => entry.manifest)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return manifests.flatMap((manifest) => {
    const command = registerCommandLine(manifest.id);
    if (command === null) return [];
    return [
      {
        provider: manifest.id,
        instanceApp: statuses.get(manifest.id) ?? 'none',
        workspaceApps: manifest.workspaceApps === true,
        callbackUrl: new URL(`/v1/oauth/${manifest.id}/callback`, publicBaseUrl).toString(),
        scopes: manifest.auth.scopes === undefined ? null : [...manifest.auth.scopes],
        setupCaveats: [...(manifest.setupCaveats ?? [])],
        command,
      },
    ];
  });
}
