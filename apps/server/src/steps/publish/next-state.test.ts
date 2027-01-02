import type { StateReason } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import type { ProviderFault } from '../../base/broker/provider-fault.ts';
import type { SendRow } from '../../records/sends/read.ts';
import type { SendTarget } from '../../records/sends/standing.ts';
import {
  type Answered,
  LOST,
  mayHaveSent,
  type NextFacts,
  nextState,
  type SendView,
} from './next-state.ts';
import { MAX_ATTEMPTS, type Plan } from './plan.ts';

const NOW = Temporal.Instant.from('2026-11-02T09:00:00Z');
const HASH = Buffer.alloc(32, 1);
const OTHER_HASH = Buffer.alloc(32, 2);
const SEND = '01900000-0000-7000-8000-00000000000a';
const ATTEMPT = '01900000-0000-7000-8000-00000000000b';
const EARLIER = '01900000-0000-7000-8000-00000000000c';
const NOT_STARTED: Answered = { kind: 'not_started' };
const NO_FILE = { code: 'media_damaged', message: null };
const PENDING: Answered = { kind: 'pending', pollAfterMs: 1000 };

const target: SendTarget = {
  social_account_id: 'channel-1',
  provider: 'fake',
  publish_type: 'post',
  content_hash: HASH,
  frozen_at: null,
  resend_send_id: null,
};

const facts: NextFacts = {
  attemptCount: 1,
  deadlineAt: NOW.add({ hours: 48 }),
  now: NOW,
  random: (min) => min,
  asyncElapsedMs: null,
  asyncGiveUpAfterMs: null,
  counted: true,
  channelBlock: null,
  cancelRequested: false,
};

function part(row: Partial<SendRow>): SendRow {
  return {
    position: 0,
    role: 'main',
    social_account_id: 'channel-1',
    provider: 'fake',
    publish_type: 'post',
    content_hash: HASH,
    frozen_at: null,
    rendered_text: 'Ahoj',
    state: 'ready',
    basis: 'new',
    refusal: null,
    resent: false,
    send_id: null,
    attempt_id: null,
    opened_at: null,
    settled_at: null,
    remote_id: null,
    remote_url: null,
    anchor: null,
    ...row,
  };
}

const open = (row: Partial<SendRow> = {}) =>
  part({ state: 'open', basis: null, send_id: SEND, attempt_id: ATTEMPT, ...row });
const confirmed = (row: Partial<SendRow> = {}) =>
  part({ state: 'confirmed', basis: null, send_id: SEND, remote_id: 'r-1', ...row });
const refused = (refusal: ProviderFault, attempt = ATTEMPT) =>
  part({ basis: 'refused', send_id: SEND, attempt_id: attempt, refusal });

function next(row: SendRow | undefined, answer: Answered = LOST, given: Partial<NextFacts> = {}) {
  return nextState({ part: row, target, attemptId: ATTEMPT, answer }, { ...facts, ...given });
}

const invalid: Partial<Plan> = {
  state: 'failed',
  reason: 'permanent_error',
  errorCode: 'snapshot_invalid',
};
const safeRetry: Partial<Plan> = {
  state: 'retry_wait',
  reason: 'interrupted_safe',
  outcome: 'interrupted',
};

describe('what the record says without an answer (PUB-01)', () => {
  it.each<[string, SendRow | undefined, Partial<Plan>]>([
    ['no record', undefined, safeRetry],
    ['a new part', part({}), safeRetry],
    [
      'a refusal of an earlier attempt',
      refused({ kind: 'permanent', code: 'x' }, EARLIER),
      safeRetry,
    ],
    [
      'a send whose result is unknown',
      open(),
      { state: 'verifying', reason: 'interrupted_after_send' },
    ],
    ['a live part', confirmed(), { state: 'published', remoteId: 'r-1' }],
    ['a live part without a kept hash', confirmed({ content_hash: null }), { state: 'published' }],
    ['a live part with other content', confirmed({ content_hash: OTHER_HASH }), invalid],
    ['a live part of another channel', confirmed({ social_account_id: 'channel-2' }), invalid],
    ['an open part of another provider', open({ provider: 'other' }), invalid],
    ['an absent part of another channel', part({ basis: 'absent', provider: 'other' }), invalid],
    [
      'an open part with a refusal',
      open({ resent: true, refusal: { kind: 'absent' } }),
      { state: 'unconfirmed', reason: 'ambiguous_response', outcome: 'verify_absent' },
    ],
    [
      'a refusal for the token after the send',
      open({ refusal: { kind: 'auth_revoked' } }),
      { state: 'unconfirmed', outcome: 'auth_revoked', errorCode: 'auth_revoked' },
    ],
    [
      'a permanent refusal by this attempt',
      refused({ kind: 'permanent', code: 'too_long' }),
      { state: 'failed', reason: 'permanent_error', errorCode: 'too_long' },
    ],
    [
      'a passing refusal by this attempt',
      refused({ kind: 'transient' }),
      { state: 'retry_wait', reason: 'transient_error' },
    ],
  ])('%s', (_name, row, expected) => {
    expect(next(row)).toMatchObject(expected);
  });

  it('retries a confirmed re-send that has not started', () => {
    const view: SendView = {
      part: open({ attempt_id: EARLIER }),
      target: { ...target, resend_send_id: SEND },
      attemptId: ATTEMPT,
      answer: LOST,
    };
    expect(nextState(view, facts)).toMatchObject(safeRetry);
    expect(nextState(view, { ...facts, cancelRequested: true })).toMatchObject({
      state: 'unconfirmed',
    });
    expect(mayHaveSent(view)).toBe(true);
    const foreign = { ...view, target: { ...target, resend_send_id: EARLIER } };
    expect(nextState(foreign, facts)).toMatchObject({ state: 'verifying' });
    expect(mayHaveSent(foreign)).toBe(true);
  });

  it('waits for the reset the network named, at most a day', () => {
    const at = (hours: number) => NOW.add({ hours }).toString();
    const limited = (hours: number) => next(refused({ kind: 'rate_limited', retryAt: at(hours) }));
    expect(limited(2)).toMatchObject({ state: 'retry_wait', reason: 'rate_limited' });
    expect(limited(2).runAt?.toString()).toBe(at(2));
    expect(limited(87_660).runAt?.toString()).toBe(at(24));
  });
});

describe('what an answer adds while nothing went out', () => {
  const block = (reason: StateReason): Partial<Plan> => ({ state: 'blocked', reason });
  const later: Partial<Plan> = { state: 'retry_wait', reason: 'interrupted_safe', uncounted: true };

  it.each<[string, Answered, Partial<Plan>, Partial<NextFacts>?]>([
    ['the broker was not reached', NOT_STARTED, later],
    ['another run is alive', { kind: 'refused', reason: 'running' }, later],
    ['the broker stops', { kind: 'refused', reason: 'stopping' }, later],
    ['the instance is paused', { kind: 'refused', reason: 'paused' }, later],
    [
      'the same while the network was processing',
      { kind: 'refused', reason: 'running' },
      { state: 'retry_wait', reason: 'provider_processing' },
      { counted: false },
    ],
    ['the send was cancelled', { kind: 'refused', reason: 'canceled' }, { state: 'canceled' }],
    ['the app is disabled', { kind: 'refused', reason: 'app' }, block('app_credentials_invalid')],
    [
      'the token is missing',
      { kind: 'refused', reason: 'no_credential' },
      block('account_needs_reauth'),
    ],
    [
      'the channel is not active',
      { kind: 'refused', reason: 'channel' },
      block('account_disabled'),
      { channelBlock: 'account_disabled' },
    ],
    ['the channel was active again', { kind: 'refused', reason: 'channel' }, later],
    [
      'the content is broken',
      { kind: 'invalid', code: 'snapshot_invalid' },
      { state: 'failed', errorCode: 'snapshot_invalid' },
    ],
    [
      'a file has other bytes',
      { kind: 'file', state: 'damaged' },
      { state: 'failed', reason: 'media_damaged', outcome: 'retry_not_sent', lastError: NO_FILE },
    ],
    [
      'a file is away',
      { kind: 'file', state: 'away' },
      { state: 'retry_wait', reason: 'transient_error', errorCode: 'media_damaged' },
    ],
    [
      'a file is still away at the last attempt',
      { kind: 'file', state: 'away' },
      { state: 'failed', reason: 'media_damaged', outcome: 'retry_not_sent', lastError: NO_FILE },
      { attemptCount: MAX_ATTEMPTS },
    ],
    [
      'the network still works on it',
      { kind: 'pending', pollAfterMs: 5000 },
      { state: 'retry_wait', reason: 'provider_processing' },
    ],
    [
      'the token expired and was refreshed',
      { kind: 'failed', error: { kind: 'auth_expired' }, refresh: 'refreshed' },
      { state: 'retry_wait', reason: 'auth_refreshed' },
    ],
    [
      'the token is lost',
      { kind: 'failed', error: { kind: 'auth_expired' }, refresh: 'lost' },
      block('refresh_token_lost'),
    ],
    [
      'the network refused the token',
      { kind: 'failed', error: { kind: 'auth_revoked' } },
      block('account_needs_reauth'),
    ],
    [
      'an unclear error before the send',
      { kind: 'failed', error: { kind: 'ambiguous' } },
      { state: 'retry_wait', reason: 'interrupted_safe' },
    ],
  ])('%s', (_name, answer, expected, given) => {
    expect(next(part({}), answer, given)).toMatchObject(expected);
    expect(next(undefined, answer, given)).toMatchObject(expected);
  });

  it('gives up on a network that never finishes', () => {
    const given = { asyncElapsedMs: 2000, asyncGiveUpAfterMs: 1000 };
    expect(next(part({}), { kind: 'pending', pollAfterMs: 5 }, given)).toMatchObject({
      state: 'failed',
      reason: 'async_give_up',
    });
  });
});

describe('an answer never outweighs the record (PUB-01)', () => {
  const answers: readonly Answered[] = [
    LOST,
    NOT_STARTED,
    { kind: 'settled' },
    { kind: 'pending', pollAfterMs: 5 },
    { kind: 'failed', error: { kind: 'transient' } },
    { kind: 'failed', error: { kind: 'permanent', code: 'x' } },
    { kind: 'invalid', code: 'snapshot_invalid' },
    { kind: 'refused', reason: 'canceled' },
    { kind: 'refused', reason: 'running' },
    { kind: 'file', state: 'damaged' },
    { kind: 'file', state: 'away' },
  ];

  it('checks a send whose result is unknown, whatever was answered', () => {
    for (const answer of answers) expect(next(open(), answer).state).toBe('verifying');
  });

  it('publishes a live part, whatever was answered', () => {
    for (const answer of answers) expect(next(confirmed(), answer).state).toBe('published');
  });

  it('says when a live part went live, and takes now when the record has no time', () => {
    const settled_at = new Date(NOW.epochMilliseconds - 3_600_000);
    expect(next(confirmed({ settled_at })).liveAt).toEqual(NOW.subtract({ hours: 1 }));
    expect(next(confirmed()).liveAt).toEqual(NOW);
  });
});

describe('a part whose refusal needs a recheck', () => {
  const recheck = open({ refusal: { kind: 'transient', unproven: true } });

  it.each<[string, Answered, Partial<NextFacts>, Partial<Plan>]>([
    ['is tried again', { kind: 'settled' }, {}, { state: 'retry_wait' }],
    [
      'is checked after the last try',
      { kind: 'settled' },
      { attemptCount: 6 },
      { state: 'verifying' },
    ],
  ])('%s', (_, answer, given, expected) => {
    expect(next(recheck, answer, given)).toMatchObject(expected);
  });

  it.each<[string, Answered, Partial<NextFacts>, Partial<Plan>]>([
    ['waits for a network that still processes', PENDING, {}, { state: 'retry_wait' }],
    [
      'is checked when that takes too long',
      PENDING,
      { asyncElapsedMs: 2, asyncGiveUpAfterMs: 1 },
      { state: 'verifying' },
    ],
    ['is tried again after a crash', LOST, {}, { state: 'retry_wait' }],
    [
      'is checked after a crash when a cancel was asked for',
      LOST,
      { cancelRequested: true },
      { state: 'verifying' },
    ],
    ['is checked after a crash of the last try', LOST, { attemptCount: 6 }, { state: 'verifying' }],
    [
      'is checked when it is canceled',
      { kind: 'refused', reason: 'canceled' },
      {},
      { state: 'verifying' },
    ],
    [
      'goes to a person when the app is off',
      { kind: 'refused', reason: 'app' },
      {},
      { state: 'unconfirmed' },
    ],
    [
      'is checked when its content is invalid',
      { kind: 'invalid', code: 'x' },
      {},
      { state: 'verifying' },
    ],
  ])('%s, in a later try that sent nothing', (_, answer, given, expected) => {
    expect(next({ ...recheck, attempt_id: EARLIER }, answer, given)).toMatchObject(expected);
  });

  it('goes to a person once it is scheduled anew', () => {
    const scheduled = { ...recheck, frozen_at: new Date(1) };
    expect(next(scheduled, { kind: 'settled' })).toMatchObject({ state: 'unconfirmed' });
  });
});
