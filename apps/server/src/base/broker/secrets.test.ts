import { describe, expect, it } from 'vitest';
import {
  holdSecret,
  holdSecretsOf,
  keepingSecrets,
  secretFreeLogger,
  withoutSecrets,
} from './secrets.ts';

const SECRET = 'CANARY~se/cret+täst?&=';

function cleaned<T>(value: T, hold: () => void = () => holdSecret(SECRET)): Promise<T> {
  return keepingSecrets(async () => {
    hold();
    return withoutSecrets(value);
  });
}

describe('taking secrets out of an answer (SEC-08)', () => {
  it.each([
    ['plain', SECRET],
    ['URL-encoded', encodeURIComponent(SECRET)],
    ['form-encoded', new URLSearchParams({ s: SECRET }).toString().slice(2)],
    [
      'URL-encoded in small letters',
      encodeURIComponent(SECRET)
        .replaceAll('%2F', '%2f')
        .replaceAll('%2B', '%2b')
        .replaceAll('%C3%A4', '%c3%a4')
        .replaceAll('%3F', '%3f')
        .replaceAll('%3D', '%3d'),
    ],
  ])('removes a secret that is %s', async (_form, text) => {
    expect(await cleaned(`before ${text} after`)).toBe('before [removed] after');
  });

  it.each(['base64', 'base64url'] as const)(
    'removes it from %s wherever it starts',
    async (form) => {
      for (const before of ['', 'a', 'ab', 'abc', 'abcd']) {
        const text = Buffer.from(`${before}${SECRET}:tail`).toString(form);
        const left = await cleaned(text);
        expect(left).toContain('[removed]');
        const seen = Buffer.from(left.replace('[removed]', ''), 'base64').toString();
        expect(seen).not.toContain('CANARY');
      }
    },
  );

  it('cleans nested values and field names, and leaves other values as they are', async () => {
    const value = { [SECRET]: [{ note: SECRET }], count: 3, none: null, yes: true };
    expect(await cleaned(value)).toEqual({
      '[removed]': [{ note: '[removed]' }],
      count: 3,
      none: null,
      yes: true,
    });
  });

  it('removes the longer of two secrets first, so none of its end is left', async () => {
    const both = () => {
      holdSecret('CANARY_one');
      holdSecret('CANARY_one_and_more');
    };
    expect(await cleaned('CANARY_one_and_more CANARY_one', both)).toBe('[removed] [removed]');
  });

  it('holds every text of a credential but the fields known to be public', async () => {
    const credential = {
      accessToken: 'token-of-the-network',
      handle: 'alice.example.test',
      session: { nonce: 'nonce-of-the-session', scopes: ['write:statuses'] },
    };
    const text = 'token-of-the-network nonce-of-the-session alice.example.test write:statuses';
    expect(await cleaned(text, () => holdSecretsOf(credential))).toBe(
      '[removed] [removed] alice.example.test write:statuses',
    );
  });

  it('leaves values too short to tell from ordinary words', async () => {
    expect(await cleaned('a bot named news', () => holdSecret('news'))).toBe('a bot named news');
  });

  it('keeps the secrets of two actions apart', async () => {
    const [mine, other] = await Promise.all([cleaned(SECRET), cleaned(SECRET, () => undefined)]);
    expect([mine, other]).toEqual(['[removed]', SECRET]);
  });

  it('cleans what a network runtime logs', async () => {
    const logged: unknown[] = [];
    const log = (fields: unknown, msg: string) => logged.push([fields, msg]);
    const logger = secretFreeLogger({ debug: log, info: log, warn: log, error: log } as never);
    await keepingSecrets(async () => {
      holdSecret(SECRET);
      logger.warn({ detail: SECRET }, `failed with ${SECRET}`);
    });
    expect(logged).toEqual([[{ detail: '[removed]' }, 'failed with [removed]']]);
  });
});
