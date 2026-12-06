export type AccessToken = { readonly clientId: string; readonly clientSecret: string };

export class ConfigError extends Error {}

const ACCESS_ID = 'CF_ACCESS_CLIENT_ID';
const ACCESS_SECRET = 'CF_ACCESS_CLIENT_SECRET';

export function accessFromEnv(env: Readonly<Record<string, string | undefined>>) {
  const clientId = env[ACCESS_ID] ?? '';
  const clientSecret = env[ACCESS_SECRET] ?? '';
  if (clientId === '' && clientSecret === '') return null;
  if (clientId === '' || clientSecret === '') {
    throw new ConfigError(`set both ${ACCESS_ID} and ${ACCESS_SECRET}, or neither`);
  }
  return { clientId, clientSecret } satisfies AccessToken;
}

export function apiHeaders(key: string, access: AccessToken | null): Record<string, string> {
  const headers: Record<string, string> = { authorization: `Bearer ${key}` };
  if (access !== null) {
    headers['cf-access-client-id'] = access.clientId;
    headers['cf-access-client-secret'] = access.clientSecret;
  }
  return headers;
}

export const PERMALINK_CONTEXT = Object.freeze({});

export function isAccessLogin(url: string, contentType: string): boolean {
  const host = URL.parse(url)?.hostname ?? '';
  if (host === 'cloudflareaccess.com' || host.endsWith('.cloudflareaccess.com')) return true;
  return url.includes('/cdn-cgi/access/') || contentType.toLowerCase().startsWith('text/html');
}
