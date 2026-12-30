import { HttpError } from '../../../base/http/errors.ts';
import { type PasskeySite, passkeySite } from '../../../infrastructure/passkeys/site.ts';
import type { AuthDeps } from '../routes.ts';

export function siteOf({ publicBaseUrl }: Pick<AuthDeps, 'publicBaseUrl'>): PasskeySite {
  const site = passkeySite(publicBaseUrl);
  if (site === null) {
    throw new HttpError('conflict', 'Passkeys need HTTPS and a host name, not an IP address.', {
      details: [{ path: 'body', code: 'passkey_no_host' }],
    });
  }
  return site;
}
