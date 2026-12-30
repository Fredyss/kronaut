import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { PasskeyRequestSchema, requestOptions } from './request.ts';
import { passkeySite } from './site.ts';

describe('where passkeys work (AUTH-07)', () => {
  it.each([
    ['https://app.example.test', 'app.example.test', 'https://app.example.test'],
    ['https://app.example.test:8443/', 'app.example.test', 'https://app.example.test:8443'],
    ['http://localhost:3000', 'localhost', 'http://localhost:3000'],
  ])('works at %s', (url, rpId, origin) => {
    expect(passkeySite(url)).toEqual({ rpId, origin });
  });

  it.each([
    'http://app.example.test',
    'https://192.0.2.10',
    'https://[2001:db8::1]',
    'http://127.0.0.1:3000',
  ])('does not work at %s', (url) => {
    expect(passkeySite(url)).toBeNull();
  });
});

describe('the request that signs in (AUTH-07)', () => {
  it('asks for a fingerprint, a face or a PIN and names no passkey', async () => {
    const challenge = randomBytes(56);
    const site = { rpId: 'app.example.test', origin: 'https://app.example.test' };
    const request = await requestOptions(site, challenge);
    expect(request).toEqual({
      challenge: challenge.toString('base64url'),
      rpId: 'app.example.test',
      timeout: 300_000,
      userVerification: 'required',
    });
    expect(PasskeyRequestSchema.parse(request)).toEqual(request);
  });
});
