import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { appAloneReaders } from './second-factor.ts';

describe('who decides whether an account has a second factor (AUTH-07)', () => {
  it('is one place in the server', () => {
    const sources = serverSources(join(import.meta.dirname, '..', '..'));
    expect(sources.has('apps/server/src/identity/auth/second-factor/account.ts')).toBe(true);
    expect(appAloneReaders(sources)).toEqual([]);
  });

  it.each([
    'if (account.seed === null) return open();',
    'const { passwordHash, seed } = account;',
    "select(['id', 'totp_kek_version'])",
    'const on = row.totp_secret_ciphertext !== null;',
    'sql`select totp_enabled from auth_login_lookup(1)`',
  ])('finds a file with %s', (source) => {
    const second = 'apps/server/src/identity/auth/second-factor';
    const sources = new Map([
      ['apps/server/src/identity/auth/sign-in.ts', source],
      [`${second}/account.ts`, source],
      [`${second}/testing.ts`, source],
      ['apps/server/src/identity/auth/setup.ts', 'const { seed, ground } = pending;'],
    ]);
    expect(appAloneReaders(sources)).toEqual(['apps/server/src/identity/auth/sign-in.ts']);
  });
});
