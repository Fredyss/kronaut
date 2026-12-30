import { describe, expect, it } from 'vitest';
import { siteOf } from './passkey-site.ts';

describe('where passkeys work (AUTH-07)', () => {
  it('gives the host and the origin of the instance', () => {
    expect(siteOf({ publicBaseUrl: 'https://kronaut.example.test' })).toEqual({
      rpId: 'kronaut.example.test',
      origin: 'https://kronaut.example.test',
    });
  });

  it.each(['http://kronaut.example.test', 'https://192.0.2.1', 'https://[2001:db8::1]'])(
    'refuses %s with a conflict',
    (publicBaseUrl) => {
      expect(() => siteOf({ publicBaseUrl })).toThrowError(
        expect.objectContaining({
          code: 'conflict',
          details: [{ path: 'body', code: 'passkey_no_host' }],
        }),
      );
    },
  );
});
