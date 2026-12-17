import type { ProviderError } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import type { PublicRefusal } from './public-refusal.ts';
import { failureForStatus, type StatusPolicy } from './status-failure.ts';
import { TEST_NOW } from './testing.ts';

const limited: ProviderError = { kind: 'transient', detail: 'limited' };
const refusal: PublicRefusal = {
  kind: 'transient',
  status: 429,
  basis: { kind: 'unverified', question: 'test' },
};
const policy: StatusPolicy = { rateLimited: () => limited, publicRefusals: [refusal] };

describe('failureForStatus defaults', () => {
  it('treats a 401 as expired, so the refresh path confirms it', () => {
    expect(failureForStatus(401, 'public', policy)).toEqual({ kind: 'auth_expired' });
  });

  it('keeps an unknown 4xx ambiguous on a public step', () => {
    expect(failureForStatus(404, 'public', policy)).toEqual({
      kind: 'ambiguous',
      detail: 'http_404',
    });
    expect(failureForStatus(404, 'private', policy)).toEqual({
      kind: 'permanent',
      code: 'unexpected_status',
      detail: 'http_404',
    });
  });

  it('retries a timed-out request only off a public step', () => {
    expect(failureForStatus(408, 'private', policy)).toEqual({
      kind: 'transient',
      detail: 'http_408',
    });
    expect(failureForStatus(425, 'public', policy)).toEqual({
      kind: 'ambiguous',
      detail: 'http_425',
    });
  });

  it('never treats a public 5xx as safe to retry', () => {
    expect(failureForStatus(500, 'public', policy)).toEqual({
      kind: 'ambiguous',
      detail: 'http_500',
    });
    expect(failureForStatus(500, 'private', policy)).toEqual({
      kind: 'transient',
      detail: 'http_500',
    });
  });

  it('uses the provider rate limit and lets known errors win', () => {
    expect(failureForStatus(429, 'public', policy)).toBe(limited);
    const known: ProviderError = { kind: 'duplicate' };
    expect(failureForStatus(429, 'public', { ...policy, known: () => known })).toBe(known);
  });

  it('treats any other status as an unexpected response', () => {
    expect(failureForStatus(302, 'public', policy)).toEqual({
      kind: 'ambiguous',
      detail: 'unexpected_response',
    });
  });
});

describe('failureForStatus public refusals', () => {
  const resetAt = TEST_NOW.add({ minutes: 5 });
  const unlisted: StatusPolicy = {
    rateLimited: () => ({ kind: 'rate_limited', scope: 'account', resetAt }),
    known: () => ({ kind: 'transient', detail: 'busy' }),
    publicRefusals: [],
  };

  it('turns a known transient into ambiguous on a public step without a listed refusal', () => {
    expect(failureForStatus(400, 'public', unlisted)).toEqual({
      kind: 'ambiguous',
      detail: 'busy',
    });
    expect(failureForStatus(400, 'private', unlisted)).toEqual({
      kind: 'transient',
      detail: 'busy',
    });
  });

  it('turns the 429 branch into ambiguous on a public step without a listed refusal', () => {
    const { known: _known, ...plain } = unlisted;
    expect(failureForStatus(429, 'public', plain)).toEqual({
      kind: 'ambiguous',
      detail: 'http_429',
    });
    expect(failureForStatus(429, 'private', plain)).toEqual({
      kind: 'rate_limited',
      scope: 'account',
      resetAt,
    });
  });

  it('matches a listed refusal on the network code', () => {
    const nonce: PublicRefusal = { ...refusal, status: 401, code: 'use_dpop_nonce' };
    const transient: StatusPolicy = {
      ...unlisted,
      unauthorized: () => ({ kind: 'transient', detail: 'nonce' }),
      publicRefusals: [nonce],
    };
    const { known: _known, ...listed } = transient;
    expect(failureForStatus(401, 'public', { ...listed, networkCode: 'use_dpop_nonce' })).toEqual({
      kind: 'transient',
      detail: 'nonce',
    });
    expect(failureForStatus(401, 'public', { ...listed, networkCode: 'other' }).kind).toBe(
      'ambiguous',
    );
  });
});
