import { describe, expect, it } from 'vitest';
import {
  accessFromEnv,
  apiHeaders,
  ConfigError,
  isAccessLogin,
  PERMALINK_CONTEXT,
} from './headers.ts';
import { redact } from './redact.ts';

const ACCESS = { clientId: 'id-0123456789.access', clientSecret: 'secret-0123456789abcdef' };

describe('accessFromEnv', () => {
  it('reads both values, none, or refuses one alone', () => {
    expect(
      accessFromEnv({
        CF_ACCESS_CLIENT_ID: ACCESS.clientId,
        CF_ACCESS_CLIENT_SECRET: ACCESS.clientSecret,
      }),
    ).toEqual(ACCESS);
    expect(accessFromEnv({})).toBeNull();
    expect(() => accessFromEnv({ CF_ACCESS_CLIENT_ID: ACCESS.clientId })).toThrow(ConfigError);
    expect(() => accessFromEnv({ CF_ACCESS_CLIENT_SECRET: ACCESS.clientSecret })).toThrow(
      ConfigError,
    );
  });
});

describe('header split', () => {
  it('sends the key and the Access headers to the API only', () => {
    expect(apiHeaders('kro_k', ACCESS)).toEqual({
      authorization: 'Bearer kro_k',
      'cf-access-client-id': ACCESS.clientId,
      'cf-access-client-secret': ACCESS.clientSecret,
    });
    expect(apiHeaders('kro_k', null)).toEqual({ authorization: 'Bearer kro_k' });
    expect(PERMALINK_CONTEXT).toEqual({});
  });
});

describe('isAccessLogin', () => {
  it('spots the Access login page but not the API JSON', () => {
    const login = 'https://team.cloudflareaccess.com/cdn-cgi/access/login/kronaut.example.com';
    expect(isAccessLogin(login, 'text/html; charset=utf-8')).toBe(true);
    expect(isAccessLogin('https://kronaut.example.com/cdn-cgi/access/login', '')).toBe(true);
    expect(isAccessLogin('https://kronaut.example.com/v1/x', 'text/html')).toBe(true);
    expect(isAccessLogin('https://kronaut.example.com/v1/x', 'application/json')).toBe(false);
  });
});

describe('redact Access values', () => {
  it('removes the given values and Access header lines', () => {
    const text = [
      `client ${ACCESS.clientId} and ${ACCESS.clientSecret}`,
      'CF-Access-Client-Id: other-id.access',
      '{"cf_access_client_secret":"other-secret"}',
    ].join('\n');
    expect(redact(text, [ACCESS.clientId, ACCESS.clientSecret])).toBe(
      [
        'client [redacted] and [redacted]',
        'CF-Access-Client-Id: [redacted]',
        '{"cf_access_client_secret":"[redacted]"}',
      ].join('\n'),
    );
  });
});
