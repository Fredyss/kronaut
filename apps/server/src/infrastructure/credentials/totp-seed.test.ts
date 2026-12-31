import { createKeyring } from '@kronaut/credentials';
import { expect, it } from 'vitest';
import { openTotpSeed, sealTotpSeed } from './totp-seed.ts';

const PERSON = '01900000-0000-7000-8000-000000000001';
const OTHER = '01900000-0000-7000-8000-000000000002';
const SEED = Buffer.from('12345678901234567890', 'ascii');
const keyring = createKeyring(new Map([[1, Buffer.alloc(32, 7)]]));

it('opens a secret that was sealed while it stood in the row of its person', () => {
  const before = {
    ciphertext: Buffer.from(
      '978148c5ad07170d1d7df39d9b0423f24e1b98a5bb540d26b87fb289f71c88bacb54fe823de7d418b073e7ccac5a',
      'hex',
    ),
    nonce: Buffer.from('f9692da10c7a6f487a6eb622', 'hex'),
    wrapped_dek: Buffer.from(
      'be67e5edbf7c766b54e6d98027f07edf5a141333f55c083f6f464433bfca83583802c35c916bf5527dc23b37f4ceec3ce4bfd49ac84a5632a3a4d43f',
      'hex',
    ),
    kek_version: 1,
  };
  expect(openTotpSeed(keyring, PERSON, before)).toEqual(SEED);
});

it('opens a secret for its own person only', () => {
  const sealed = sealTotpSeed(keyring, PERSON, SEED);
  expect(openTotpSeed(keyring, PERSON, sealed)).toEqual(SEED);
  expect(() => openTotpSeed(keyring, OTHER, sealed)).toThrow();
});
