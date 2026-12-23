import { describe, expect, it } from 'vitest';
import {
  isLoopbackHost,
  isLoopbackRedirect,
  redirectMatches,
  validRedirectUri,
} from './redirect.ts';

describe('validRedirectUri', () => {
  it.each([
    'https://chatgpt.com/connector_platform_oauth_redirect',
    'http://127.0.0.1:33418/callback',
    'http://[::1]/callback',
    'http://localhost:8080/callback',
    'http://localhost/callback',
  ])('accepts %s', (uri) => {
    expect(validRedirectUri(uri)).toBe(true);
  });

  it.each([
    'http://example.com/callback',
    'http://localhost.example.com/callback',
    'https://example.com/callback#frag',
    'https://user:pw@example.com/callback',
    'HTTPS://example.com/callback',
    'custom.app:/callback',
    'not a url',
  ])('refuses %s', (uri) => {
    expect(validRedirectUri(uri)).toBe(false);
  });
});

describe('redirectMatches', () => {
  const registered = ['https://app.example.com/cb', 'http://127.0.0.1/cb?x=1'];

  it('matches an https URI only exactly', () => {
    expect(redirectMatches(registered, 'https://app.example.com/cb')).toBe(true);
    expect(redirectMatches(registered, 'https://app.example.com/cb/')).toBe(false);
    expect(redirectMatches(registered, 'https://app.example.com:8443/cb')).toBe(false);
  });

  it('ignores the port of a loopback URI', () => {
    expect(redirectMatches(registered, 'http://127.0.0.1:51234/cb?x=1')).toBe(true);
  });

  it('still matches the loopback host, path and query exactly', () => {
    expect(redirectMatches(registered, 'http://[::1]:51234/cb?x=1')).toBe(false);
    expect(redirectMatches(registered, 'http://127.0.0.1:51234/other?x=1')).toBe(false);
    expect(redirectMatches(registered, 'http://127.0.0.1:51234/cb?x=2')).toBe(false);
  });

  it('matches a registered localhost URI on any port, as Claude Code and Cursor redirect', () => {
    const native = ['http://localhost/callback', 'http://127.0.0.1/callback'];
    expect(redirectMatches(native, 'http://localhost:3118/callback')).toBe(true);
    expect(
      redirectMatches(['http://localhost:8787/callback'], 'http://localhost:51234/callback'),
    ).toBe(true);
    expect(redirectMatches(native, 'http://localhost:3118/other')).toBe(false);
  });

  it('never lets a localhost request match a 127.0.0.1 registration or the reverse', () => {
    expect(redirectMatches(['http://127.0.0.1/callback'], 'http://localhost:3118/callback')).toBe(
      false,
    );
    expect(redirectMatches(['http://localhost/callback'], 'http://127.0.0.1:3118/callback')).toBe(
      false,
    );
  });

  it('flags a localhost redirect as loopback for the consent warning', () => {
    expect(isLoopbackRedirect('http://localhost:3118/callback')).toBe(true);
    expect(isLoopbackRedirect('https://localhost/callback')).toBe(false);
  });
});

describe('isLoopbackHost', () => {
  it.each([
    ['127.0.0.1:51234', true],
    ['[::1]:8080', true],
    ['localhost', true],
    ['chat.example.test', false],
    ['localhost.example.test', false],
  ])('%s -> %s', (host, expected) => {
    expect(isLoopbackHost(host)).toBe(expected);
  });
});
