import { describe, expect, it } from 'vitest';
import {
  clientIdValid,
  cliRegistration,
  type RegistrationShape,
  registerCommandLine,
  registrableProviders,
  registrationShape,
  removeCommandLine,
  replaceSecretCommandLine,
  type StdinLine,
} from './registration.ts';

const DISCORD_SECRET = {
  secret: 'client_secret',
  env: 'DISCORD_CLIENT_SECRET',
} as const satisfies StdinLine;

const EXPECTED: Readonly<Record<string, RegistrationShape>> = {
  bluesky: { clientIdLabel: null, stdin: [] },
  discord: { clientIdLabel: 'discord client id', stdin: [DISCORD_SECRET] },
  discord_bot: {
    clientIdLabel: 'discord client id',
    stdin: [DISCORD_SECRET, { secret: 'bot_token', env: 'DISCORD_BOT_TOKEN' }],
  },
  facebook: {
    clientIdLabel: 'meta app id',
    stdin: [{ secret: 'app_secret', env: 'META_APP_SECRET' }],
  },
  instagram: {
    clientIdLabel: 'instagram app id',
    stdin: [{ secret: 'app_secret', env: 'INSTAGRAM_APP_SECRET' }],
  },
  linkedin: {
    clientIdLabel: 'linkedin client id',
    stdin: [{ secret: 'client_secret', env: 'LINKEDIN_CLIENT_SECRET' }],
  },
  pinterest: {
    clientIdLabel: 'pinterest app id',
    stdin: [{ secret: 'client_secret', env: 'PINTEREST_APP_SECRET' }],
  },
  threads: {
    clientIdLabel: 'threads app id',
    stdin: [{ secret: 'app_secret', env: 'THREADS_APP_SECRET' }],
  },
  tiktok: {
    clientIdLabel: 'tiktok client key',
    stdin: [{ secret: 'client_secret', env: 'TIKTOK_CLIENT_SECRET' }],
  },
  x_com: {
    clientIdLabel: 'x oauth 2.0 client id',
    stdin: [{ secret: 'client_secret', env: 'X_CLIENT_SECRET' }],
  },
  youtube: {
    clientIdLabel: 'google client id',
    stdin: [{ secret: 'client_secret', env: 'GOOGLE_CLIENT_SECRET' }],
  },
};

const COMPOSE = 'docker compose run --rm -T cli kronaut provider-app register';

describe('registrableProviders', () => {
  it('lists the eleven CLI-registrable providers sorted by id', () => {
    expect(registrableProviders()).toEqual([
      'bluesky',
      'discord',
      'discord_bot',
      'facebook',
      'instagram',
      'linkedin',
      'pinterest',
      'threads',
      'tiktok',
      'x_com',
      'youtube',
    ]);
  });
});

describe('registrationShape', () => {
  it.each(Object.entries(EXPECTED))('declares the %s shape', (provider, shape) => {
    expect(registrationShape(provider)).toEqual(shape);
  });

  it.each(['mastodon', 'nope', 'constructor', 'toString', '__proto__', ''])(
    'has no shape for %j',
    (provider) => {
      expect(registrationShape(provider)).toBeUndefined();
    },
  );
});

describe('registerCommandLine', () => {
  it.each([
    [
      'instagram',
      `printf '%s' "$INSTAGRAM_APP_SECRET" | ${COMPOSE} instagram --client-id <instagram app id>`,
    ],
    [
      'x_com',
      `printf '%s' "$X_CLIENT_SECRET" | ${COMPOSE} x_com --client-id <x oauth 2.0 client id>`,
    ],
    [
      'discord_bot',
      `printf '%s\\n%s\\n' "$DISCORD_CLIENT_SECRET" "$DISCORD_BOT_TOKEN" | ${COMPOSE} discord_bot --client-id <discord client id>`,
    ],
    ['bluesky', 'docker compose run --rm cli kronaut provider-app register bluesky'],
    [
      'discord',
      `printf '%s' "$DISCORD_CLIENT_SECRET" | ${COMPOSE} discord --client-id <discord client id>`,
    ],
    ['facebook', `printf '%s' "$META_APP_SECRET" | ${COMPOSE} facebook --client-id <meta app id>`],
    [
      'linkedin',
      `printf '%s' "$LINKEDIN_CLIENT_SECRET" | ${COMPOSE} linkedin --client-id <linkedin client id>`,
    ],
    [
      'pinterest',
      `printf '%s' "$PINTEREST_APP_SECRET" | ${COMPOSE} pinterest --client-id <pinterest app id>`,
    ],
    [
      'threads',
      `printf '%s' "$THREADS_APP_SECRET" | ${COMPOSE} threads --client-id <threads app id>`,
    ],
    [
      'tiktok',
      `printf '%s' "$TIKTOK_CLIENT_SECRET" | ${COMPOSE} tiktok --client-id <tiktok client key>`,
    ],
    [
      'youtube',
      `printf '%s' "$GOOGLE_CLIENT_SECRET" | ${COMPOSE} youtube --client-id <google client id>`,
    ],
  ])('builds the %s command', (provider, line) => {
    expect(registerCommandLine(provider)).toBe(line);
  });

  it('writes the two-line printf format with a literal backslash and n', () => {
    expect(registerCommandLine('discord_bot')).toContain(String.raw`printf '%s\n%s\n' `);
  });

  it.each(['mastodon', 'nope', 'constructor', 'toString', '__proto__'])(
    'returns null for %j',
    (provider) => {
      expect(registerCommandLine(provider)).toBeNull();
    },
  );
});

describe('replaceSecretCommandLine', () => {
  const REPLACE = 'docker compose run --rm -T cli kronaut provider-app replace-secret';

  it.each([
    ['x_com', `printf '%s' "$X_CLIENT_SECRET" | ${REPLACE} x_com`],
    [
      'discord_bot',
      `printf '%s\\n%s\\n' "$DISCORD_CLIENT_SECRET" "$DISCORD_BOT_TOKEN" | ${REPLACE} discord_bot`,
    ],
    ['bluesky', null],
    ['telegram', null],
    ['nope', null],
  ])('builds the %s command', (provider, line) => {
    expect(replaceSecretCommandLine(provider)).toBe(line);
  });
});

describe('removeCommandLine', () => {
  it('names only the provider', () => {
    expect(removeCommandLine('x_com')).toBe(
      'docker compose run --rm cli kronaut provider-app remove x_com',
    );
  });
});

describe('client ids', () => {
  it.each([
    ['discord', '12345678901234567', '1234567890123456'],
    ['discord_bot', '12345678901234567890', '123456789012345678901'],
    ['facebook', '1234567890', '12ab'],
    ['instagram', '1234567890', 'abc'],
    ['linkedin', 'Ab12cd34', 'ab-12'],
    ['pinterest', '1234567', 'p1234'],
    ['threads', '1234567890', '12 34'],
    ['tiktok', 'awabc123XYZ', 'aw-abc'],
    ['x_com', 'aB-1_c', 'a b'],
    ['youtube', '123-abc.apps.googleusercontent.com', '123-ABC.apps.googleusercontent.com'],
  ] as const)('accepts and rejects a %s client id', (provider, valid, invalid) => {
    expect(clientIdValid(provider, valid)).toBe(true);
    expect(clientIdValid(provider, invalid)).toBe(false);
  });

  it.each(['bluesky', 'mastodon', 'constructor', '__proto__', ''])(
    'has no secret app for %j',
    (provider) => {
      expect(cliRegistration(provider)?.kind).not.toBe('client_secret');
    },
  );
});
