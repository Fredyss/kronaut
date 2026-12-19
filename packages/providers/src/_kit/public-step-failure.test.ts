import type { ProviderError, StepEffect } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { runtimes } from '../runtime.ts';
import { PROVIDERS, failureFor as stepFailure } from './testing/public-step.ts';
import { egressError, type ScriptedExchange } from './testing.ts';

const OUTCOMES: Readonly<Record<string, Omit<ScriptedExchange, 'url'>>> = {
  'an egress timeout': { error: egressError('timeout') },
  'a connection reset after the send': { error: egressError('network') },
  'HTTP 500': { status: 500, json: {} },
  'HTTP 503': { status: 503, text: '' },
  'HTTP 401': { status: 401, json: {} },
};

function failureFor(id: string, outcome: string, effect: StepEffect): Promise<ProviderError> {
  const answer = OUTCOMES[outcome];
  if (answer === undefined) throw new Error(`no outcome ${outcome}`);
  return stepFailure(id, [answer], effect);
}

const GUARDED_AFTER_SEND: ReadonlySet<ProviderError['kind']> = new Set([
  'auth_expired',
  'auth_revoked',
  'app_config',
]);

const PUBLIC_401: Readonly<Record<string, { kind: ProviderError['kind']; why: string }>> = {
  bluesky: {
    kind: 'auth_expired',
    why: 'a PDS 401 invalid_token can mean expired, so the token is refreshed before it counts as revoked',
  },
  discord: {
    kind: 'auth_revoked',
    why: 'a webhook 401 means the webhook is gone; the channel must reconnect',
  },
  discord_bot: {
    kind: 'app_config',
    why: 'one bot token serves every channel, so a 401 is an app incident (ADR-0061)',
  },
  linkedin: {
    kind: 'auth_revoked',
    why: 'the runtime cannot see the stored expiry, so a 401 is a revoked token',
  },
  mastodon: { kind: 'auth_revoked', why: 'Mastodon answers 401 only for a bad token' },
  telegram: {
    kind: 'app_config',
    why: 'a 401 is a wrong or revoked workspace bot token, one token for all its channels (ADR-0075)',
  },
};

const ids = runtimes.map((runtime) => runtime.id).sort();
const cases = ids.flatMap((id) => Object.keys(OUTCOMES).map((outcome) => [id, outcome] as const));
const RETRYABLE = Object.keys(OUTCOMES).filter((outcome) => outcome !== 'HTTP 401');

function expectedOnPublic(id: string, outcome: string): ProviderError['kind'] {
  return outcome === 'HTTP 401' ? (PUBLIC_401[id]?.kind ?? 'ambiguous') : 'ambiguous';
}

describe('public step failures', () => {
  it('drives a step call for every provider in the registry', () => {
    expect(Object.keys(PROVIDERS).sort()).toEqual(ids);
  });

  it('lets a 401 deviate only to a kind the pipeline turns into unconfirmed after the send', () => {
    for (const [id, { kind, why }] of Object.entries(PUBLIC_401)) {
      expect(ids).toContain(id);
      expect(GUARDED_AFTER_SEND.has(kind), `${id}: ${why}`).toBe(true);
    }
  });

  it.each(cases)('%s: %s on a public step', async (id, outcome) => {
    expect((await failureFor(id, outcome, 'public')).kind).toBe(expectedOnPublic(id, outcome));
  });

  it.each(ids.flatMap((id) => RETRYABLE.map((outcome) => [id, outcome] as const)))(
    '%s: %s on a private step stays transient',
    async (id, outcome) => {
      expect((await failureFor(id, outcome, 'private')).kind).toBe('transient');
    },
  );
});
