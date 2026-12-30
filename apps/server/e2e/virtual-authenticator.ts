import type { Page } from '@playwright/test';
import type { VirtualPasskey } from './keyed-person.ts';

export interface Authenticator {
  verifies(isUserVerified: boolean): Promise<unknown>;
  remove(): Promise<unknown>;
}

export async function addAuthenticator(
  page: Page,
  passkey: VirtualPasskey | null,
): Promise<Authenticator> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('WebAuthn.enable');
  const { authenticatorId } = await devtools.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      ...{ protocol: 'ctap2', transport: 'internal' },
      ...{ hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
    },
  });
  if (passkey !== null) {
    await devtools.send('WebAuthn.addCredential', {
      authenticatorId,
      credential: { ...passkey, isResidentCredential: true, signCount: 1 },
    });
  }
  return {
    verifies: (isUserVerified) =>
      devtools.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified }),
    remove: () => devtools.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId }),
  };
}
