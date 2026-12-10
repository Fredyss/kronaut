import { describe, expect, it } from 'vitest';
import { OAuthError } from '../../../base/http/oauth-error.ts';
import { clientMetadata, type RegistrationRequest } from './registration.ts';

const REDIRECT = 'https://chat.example.test/callback';

function refusal(req: RegistrationRequest): string | null {
  try {
    clientMetadata(req);
    return null;
  } catch (err) {
    if (err instanceof OAuthError) return err.error;
    throw err;
  }
}

describe('clientMetadata', () => {
  it('keeps the name, drops control characters and repeated URIs', () => {
    const metadata = clientMetadata({
      redirect_uris: [REDIRECT, REDIRECT, 'http://127.0.0.1/cb'],
      client_name: '  Chat\u0007 \u202Eagent\u200B ',
    });
    expect(metadata).toEqual({
      name: 'Chat agent',
      redirectUris: [REDIRECT, 'http://127.0.0.1/cb'],
    });
  });

  it('names a nameless client after its first redirect host', () => {
    expect(clientMetadata({ redirect_uris: [REDIRECT], client_name: ' ' }).name).toBe(
      'chat.example.test',
    );
  });

  it.each([
    [{ redirect_uris: [] }, 'invalid_redirect_uri'],
    [{ redirect_uris: ['http://chat.example.test/cb'] }, 'invalid_redirect_uri'],
    [{ redirect_uris: [REDIRECT, `${REDIRECT}#frag`] }, 'invalid_redirect_uri'],
    [{ redirect_uris: [REDIRECT], client_name: 'x'.repeat(121) }, 'invalid_client_metadata'],
    [
      { redirect_uris: [`https://${'a'.repeat(60)}.${'b'.repeat(60)}.example.com/cb`] },
      'invalid_client_metadata',
    ],
    [
      { redirect_uris: [REDIRECT], token_endpoint_auth_method: 'client_secret_basic' },
      'invalid_client_metadata',
    ],
    [
      { redirect_uris: [REDIRECT], grant_types: ['authorization_code', 'client_credentials'] },
      'invalid_client_metadata',
    ],
    [{ redirect_uris: [REDIRECT], response_types: ['token'] }, 'invalid_client_metadata'],
    [{ redirect_uris: [REDIRECT], grant_types: ['refresh_token'] }, 'invalid_client_metadata'],
    [{ redirect_uris: [REDIRECT], grant_types: [] }, 'invalid_client_metadata'],
  ] as const)('refuses %j with %s', (req, error) => {
    expect(refusal(req)).toBe(error);
  });

  it('accepts the flows it offers', () => {
    const req = {
      redirect_uris: [REDIRECT],
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
    };
    expect(refusal(req)).toBeNull();
  });
});
