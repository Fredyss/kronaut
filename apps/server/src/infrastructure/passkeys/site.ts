import { isIP } from 'node:net';

export interface PasskeySite {
  readonly rpId: string;
  readonly origin: string;
}

export function rpIdOf(publicUrl: string | URL): string {
  return new URL(publicUrl).hostname;
}

// Browsers make passkeys only for a host name, and only over HTTPS or on localhost.
export function passkeySite(publicUrl: string | URL): PasskeySite | null {
  const { hostname, origin, protocol } = new URL(publicUrl);
  const isAddress = hostname.startsWith('[') || isIP(hostname) !== 0;
  if (isAddress || (protocol !== 'https:' && hostname !== 'localhost')) return null;
  return { rpId: hostname, origin };
}
