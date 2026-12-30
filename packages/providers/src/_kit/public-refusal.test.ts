import type { ProviderError } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { guardPublicFailure, type PublicRefusal } from './public-refusal.ts';
import { TEST_NOW } from './testing.ts';

const limited: ProviderError = {
  kind: 'rate_limited',
  scope: 'account',
  resetAt: TEST_NOW.add({ minutes: 5 }),
};
const busy: ProviderError = { kind: 'transient', detail: 'busy' };
const basis = { kind: 'documented', fact: 'test' } as const;
const at429: PublicRefusal = { kind: 'rate_limited', status: 429, basis };

describe('guardPublicFailure', () => {
  it('turns an unlisted transient or rate_limited into ambiguous', () => {
    expect(guardPublicFailure(busy, { status: 400 }, [])).toEqual({
      kind: 'ambiguous',
      detail: 'busy',
    });
    expect(guardPublicFailure(limited, { status: 429 }, [])).toEqual({
      kind: 'ambiguous',
      detail: 'http_429',
    });
    expect(guardPublicFailure(limited, { status: 400, code: 9, subcode: 2207042 }, [])).toEqual({
      kind: 'ambiguous',
      detail: '400/9/2207042',
    });
  });

  it('passes a listed answer unchanged', () => {
    expect(guardPublicFailure(limited, { status: 429 }, [at429])).toBe(limited);
    const nonce: PublicRefusal = { kind: 'transient', status: 401, code: 'use_dpop_nonce', basis };
    expect(guardPublicFailure(busy, { status: 401, code: 'use_dpop_nonce' }, [nonce])).toBe(busy);
  });

  it.each([
    ['transient', 'resend_rechecks', true],
    ['transient', 'unverified', true],
    ['transient', 'documented', false],
    ['rate_limited', 'resend_rechecks', true],
    ['rate_limited', 'unverified', false],
    ['rate_limited', 'documented', false],
  ] as const)(
    'says whether a listed %s with the basis %s leaves a doubt',
    (kind, name, unproven) => {
      const listed = { kind, status: 400, basis: { kind: name, fact: 'x', question: 'x' } };
      const error = kind === 'transient' ? busy : limited;
      expect(guardPublicFailure(error, { status: 400 }, [listed as PublicRefusal])).toEqual(
        unproven ? { ...error, unproven: true } : error,
      );
    },
  );

  it('needs the kind and every named field to match', () => {
    expect(guardPublicFailure(busy, { status: 429 }, [at429]).kind).toBe('ambiguous');
    expect(guardPublicFailure(limited, { status: 400 }, [at429]).kind).toBe('ambiguous');
    const coded: PublicRefusal = { kind: 'rate_limited', code: 4, basis };
    expect(guardPublicFailure(limited, { status: 400, code: 4, subcode: 1 }, [coded])).toBe(
      limited,
    );
    expect(guardPublicFailure(limited, { status: 400, code: 17 }, [coded]).kind).toBe('ambiguous');
  });

  it('matches null only to an answer without that field', () => {
    const bare: PublicRefusal = { kind: 'rate_limited', status: 429, code: null, basis };
    expect(guardPublicFailure(limited, { status: 429 }, [bare])).toBe(limited);
    expect(guardPublicFailure(limited, { status: 429, code: 368 }, [bare]).kind).toBe('ambiguous');
  });

  it('never matches an entry that names no field', () => {
    const any: PublicRefusal = { kind: 'rate_limited', basis };
    expect(guardPublicFailure(limited, { status: 429 }, [any]).kind).toBe('ambiguous');
  });

  it('leaves every other kind alone', () => {
    const others: readonly ProviderError[] = [
      { kind: 'ambiguous', detail: 'x' },
      { kind: 'permanent', code: 'x' },
      { kind: 'duplicate' },
      { kind: 'auth_expired' },
      { kind: 'auth_revoked' },
      { kind: 'app_config', code: 'x' },
    ];
    for (const error of others) expect(guardPublicFailure(error, { status: 400 }, [])).toBe(error);
  });
});
