import { describe, expect, it } from 'vitest';
import { s256Matches } from './pkce.ts';

const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

describe('s256Matches', () => {
  it('accepts the RFC 7636 example pair', () => {
    expect(s256Matches(VERIFIER, CHALLENGE)).toBe(true);
  });

  it('refuses another verifier', () => {
    expect(s256Matches(`${VERIFIER.slice(0, -1)}A`, CHALLENGE)).toBe(false);
  });

  it('refuses the challenge sent back as a plain verifier', () => {
    expect(s256Matches(CHALLENGE, CHALLENGE)).toBe(false);
  });

  it('refuses a verifier shorter than 43 characters', () => {
    expect(s256Matches(VERIFIER.slice(0, 42), CHALLENGE)).toBe(false);
  });
});
