import { manifests } from '@kronaut/providers/manifests';

export const META_DELETION_PATH = '/v1/meta/:provider/deletion';
export const META_DEAUTHORIZE_PATH = '/v1/meta/:provider/deauthorize';

const META_PROVIDERS: ReadonlySet<string> = new Set(
  manifests
    .filter(
      ({ registration }) =>
        registration.kind === 'client_secret' && registration.lifecycleCallbacks === 'meta',
    )
    .map(({ id }) => id),
);

export function takesMetaCallbacks(provider: string): boolean {
  return META_PROVIDERS.has(provider);
}

export interface MetaCallbackUrls {
  readonly deauthorizeUrl: string;
  readonly deletionUrl: string;
}

function callbackUrl(path: string, provider: string, publicBaseUrl: string): string {
  return new URL(path.replace(':provider', provider), publicBaseUrl).toString();
}

export function metaCallbackUrls(provider: string, publicBaseUrl: string): MetaCallbackUrls | null {
  if (!takesMetaCallbacks(provider)) return null;
  return {
    deauthorizeUrl: callbackUrl(META_DEAUTHORIZE_PATH, provider, publicBaseUrl),
    deletionUrl: callbackUrl(META_DELETION_PATH, provider, publicBaseUrl),
  };
}
