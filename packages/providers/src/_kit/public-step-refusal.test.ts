import type { ProviderError } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import * as ig from '../instagram/testing.ts';
import { runtimes } from '../runtime.ts';
import {
  type Answer,
  failureFor,
  instagramImage,
  PUBLISH_STEPS,
  publishFailure,
  type StepFailure,
} from './testing/public-step.ts';
import { TEST_NOW } from './testing.ts';

type Kind = ProviderError['kind'];

interface Why {
  readonly why: string;
}

interface Refusal extends Why {
  readonly kind: 'transient' | 'rate_limited';
  readonly basis: 'documented' | 'resend_rechecks' | 'unverified';
}

interface Row {
  readonly step: string;
  readonly answer: string;
  readonly reply: readonly Answer[];
  readonly expected: { readonly kind: Kind } & Readonly<Record<string, unknown>>;
  readonly container?: 'kept' | 'dropped';
  readonly yearOut?: boolean;
}

const STATUSES = [400, 402, 403, 404, 408, 409, 413, 422] as const;
const EVERY_4XX = [...STATUSES];
const YEAR_S = 365 * 24 * 60 * 60;
const YEAR_OUT = TEST_NOW.add({ seconds: YEAR_S });
const KEY_WINDOW_RESET = TEST_NOW.add({ minutes: 50 });

const PUBLIC_PERMANENT: Readonly<Record<string, Why & { readonly statuses: readonly number[] }>> = {
  x_com: { statuses: [400, 402, 403, 404], why: 'X14 pf:587' },
  pinterest: { statuses: [400, 403, 404], why: 'P6 pf:638; a 404 on create is board_gone' },
  linkedin: { statuses: [400, 403, 422], why: 'L9 pf:367; a 422 without "duplicate"' },
  mastodon: { statuses: EVERY_4XX, why: 'MA1 pf:293: a refused status is a 4xx' },
  bluesky: { statuses: EVERY_4XX, why: 'an XRPC 4xx names its error; Kronaut keeps it' },
  telegram: { statuses: [400, 402, 408, 409, 413, 422], why: 'TG4 pf:502-503' },
  discord: { statuses: [400, 402, 403, 408, 409, 413, 422], why: 'D7 pf:452' },
  discord_bot: { statuses: [400, 402, 403, 408, 409, 413, 422], why: 'D7 pf:473-474' },
};

const PUBLIC_UNCONFIRMED: Readonly<Record<string, Why & { readonly kind: Kind }>> = {
  'telegram: 403': { kind: 'auth_revoked', why: 'pf:503: the bot was removed from the channel' },
  'telegram: 404': { kind: 'app_config', why: 'pf:503: one workspace bot token for all channels' },
  'discord: 404': { kind: 'auth_revoked', why: 'pf:451: the webhook is gone' },
  'discord_bot: 404': { kind: 'auth_revoked', why: 'pf:474: the channel is gone' },
};

const AFTER_SEND_GUARDED: ReadonlySet<Kind> = new Set([
  'auth_expired',
  'auth_revoked',
  'app_config',
]);

const unverified429 = (fact: string): Refusal => ({
  kind: 'rate_limited',
  basis: 'unverified',
  why: `unverified: ${fact} names the limits, not that a 429 wrote nothing`,
});
const metaCode = (n: number): Refusal => ({
  kind: 'rate_limited',
  basis: 'unverified',
  why: `unverified: pf:123 lists code ${n} for Pages, not for this endpoint`,
});

const PUBLIC_REFUSALS: Readonly<Record<string, Refusal>> = {
  'bluesky: 429': {
    kind: 'rate_limited',
    basis: 'documented',
    why: 'pf:249 "over the limit is 429"',
  },
  'bluesky: 401 use_dpop_nonce twice': {
    kind: 'transient',
    basis: 'documented',
    why: 'pf:230-231: retry once with the new nonce',
  },
  'discord: 429': { kind: 'rate_limited', basis: 'documented', why: 'D3 pf:451' },
  'discord_bot: 429': { kind: 'rate_limited', basis: 'documented', why: 'D3 pf:451, pf:472' },
  'linkedin: 429': { kind: 'rate_limited', basis: 'documented', why: 'L11 pf:369' },
  'linkedin video: 400 MEDIA_ASSET_WAITING_UPLOAD': {
    kind: 'transient',
    basis: 'unverified',
    why: 'unverified: pf:380 lists the error, not that no post was created',
  },
  'x_com: 429': { kind: 'rate_limited', basis: 'documented', why: 'X3 pf:584, X14 pf:586' },
  'facebook: 429': unverified429('pf:123'),
  'instagram: 429': unverified429('pf:45'),
  'mastodon: 429': unverified429('MA2 pf:288'),
  'pinterest: 429': unverified429('P3 pf:635'),
  'telegram: 429': unverified429('TG2 pf:501'),
  'threads: 429': unverified429('pf:171'),
  'facebook: code 4': { ...metaCode(4), basis: 'documented', why: 'M4 pf:120, pf:123' },
  'facebook: code 17': { ...metaCode(17), basis: 'documented', why: 'M4 pf:120, pf:123' },
  'facebook: code 32': { ...metaCode(32), basis: 'documented', why: 'pf:123' },
  'facebook: code 341': { ...metaCode(341), basis: 'documented', why: 'M4 pf:120' },
  'facebook: code 613': { ...metaCode(613), basis: 'documented', why: 'pf:123' },
  'facebook: code 80001': { ...metaCode(80001), basis: 'documented', why: 'pf:123' },
  'instagram: code 4': metaCode(4),
  'instagram: code 17': metaCode(17),
  'instagram: code 32': metaCode(32),
  'instagram: code 613': metaCode(613),
  'threads: code 4': metaCode(4),
  'threads: code 17': metaCode(17),
  'threads: code 32': metaCode(32),
  'threads: code 613': metaCode(613),
  'instagram: subcode 2207008': {
    kind: 'transient',
    basis: 'resend_rechecks',
    why: 'pf:50: retry only if the container is not PUBLISHED; the resend reads it first',
  },
  'instagram: subcode 2207027': { kind: 'transient', basis: 'documented', why: 'pf:37 not ready' },
  'instagram: subcode 2207042': { kind: 'rate_limited', basis: 'documented', why: 'pf:45 cap' },
  'instagram: subcode 2207020': {
    kind: 'transient',
    basis: 'documented',
    why: 'pf:49: the container expired, create a new one',
  },
  'youtube: 403 quotaExceeded': {
    kind: 'rate_limited',
    basis: 'resend_rechecks',
    why: 'pf:409, pf:395: the resend queries the upload session first',
  },
  'youtube: 400 uploadLimitExceeded': {
    kind: 'rate_limited',
    basis: 'resend_rechecks',
    why: 'pf:407, pf:395: the resend queries the upload session first',
  },
};

function refusalKind(key: string): Kind | undefined {
  return PUBLIC_REFUSALS[key]?.kind;
}

const ids = runtimes.map((runtime) => runtime.id).sort();

function statusExpected(id: string, status: number): Kind {
  const key = `${id}: ${status}`;
  return (
    refusalKind(key) ??
    PUBLIC_UNCONFIRMED[key]?.kind ??
    (PUBLIC_PERMANENT[id]?.statuses.includes(status) ? 'permanent' : 'ambiguous')
  );
}

function yearOutHeaders(id: string): Record<string, string> {
  const epoch = String(YEAR_OUT.epochMilliseconds / 1000);
  return {
    'retry-after': String(YEAR_S),
    'x-rate-limit-reset': epoch,
    'ratelimit-reset': epoch,
    'x-ratelimit-reset': id === 'mastodon' ? YEAR_OUT.toString() : String(YEAR_S),
  };
}

const statusRows: readonly Row[] = ids.flatMap((id) => [
  ...[...STATUSES, 429].map((status) => ({
    step: id,
    answer: String(status),
    reply: [{ status, json: {} }],
    expected: { kind: statusExpected(id, status) },
  })),
  {
    step: id,
    answer: '429',
    reply: [{ status: 429, json: {}, headers: yearOutHeaders(id) }],
    expected: { kind: statusExpected(id, 429) },
    yearOut: true,
  },
]);

const graph = (code: number, subcode?: number, status = 400): Answer => ({
  status,
  json: { error: { message: 'm', type: 'OAuthException', code, error_subcode: subcode } },
});

function row(step: string, answer: string, reply: Answer, expected: Kind | Row['expected']): Row {
  return {
    step,
    answer,
    reply: [reply],
    expected: typeof expected === 'string' ? { kind: expected } : expected,
  };
}

const IG_SUBCODES: ReadonlyArray<
  readonly [number, number, Row['expected'] | Kind, 'kept' | 'dropped']
> = [
  [24, 2207008, 'transient', 'kept'],
  [9007, 2207027, 'transient', 'kept'],
  [9, 2207042, 'rate_limited', 'kept'],
  [-2, 2207020, 'transient', 'dropped'],
  [-2, 2207003, 'ambiguous', 'kept'],
  [-1, 2207053, 'ambiguous', 'kept'],
  [9004, 2207052, { kind: 'permanent', code: 'media_fetch_failed' }, 'kept'],
];

const nonce: Answer = {
  status: 401,
  json: { error: 'use_dpop_nonce' },
  headers: { 'dpop-nonce': 'n1' },
};
const youtube = (status: number, reason: string): Answer => ({
  status,
  json: { error: { errors: [{ reason }] } },
});
const linkedin = (message: string): Answer => ({
  status: 400,
  text: JSON.stringify({ status: 400, message }),
});
const tiktok = (status: number, code: string): Answer => ({ status, json: { error: { code } } });

const codeRows: readonly Row[] = [
  {
    step: 'bluesky',
    answer: '401 use_dpop_nonce twice',
    reply: [nonce, nonce],
    expected: { kind: 'transient' },
  },
  ...[4, 17, 32, 341, 613, 80001].map((code) =>
    row('facebook', `code ${code}`, graph(code), 'rate_limited'),
  ),
  row('facebook', '429 with code 368', graph(368, undefined, 429), 'permanent'),
  row('facebook', 'code 1', graph(1), 'ambiguous'),
  ...['facebook', 'instagram', 'threads'].map((step) =>
    row(step, '429 with code 2', graph(2, undefined, 429), 'ambiguous'),
  ),
  row('facebook', 'code 2', graph(2), 'ambiguous'),
  row('facebook', 'code 368', graph(368), { kind: 'permanent', code: 'policy_blocked' }),
  row('facebook', 'code 506', graph(506), 'duplicate'),
  ...IG_SUBCODES.map(([code, subcode, kind, container]) => ({
    ...row('instagram', `subcode ${subcode}`, graph(code, subcode), kind),
    container,
  })),
  ...[4, 17, 32, 613].map((code) => row('instagram', `code ${code}`, graph(code), 'rate_limited')),
  row('instagram comment', 'subcode 2207008', graph(24, 2207008), 'ambiguous'),
  row('instagram comment', 'subcode 2207042', graph(9, 2207042), 'ambiguous'),
  row('instagram comment', 'code 4', graph(4), 'ambiguous'),
  row('instagram comment', '429', { status: 429, json: {} }, 'ambiguous'),
  row('instagram comment', '500', { status: 500, json: {} }, 'ambiguous'),
  row('facebook comment', 'code 4', graph(4), 'ambiguous'),
  row('facebook comment', 'code 80001', graph(80001), 'ambiguous'),
  row('facebook comment', '429', { status: 429, json: {} }, 'ambiguous'),
  row('facebook comment', '500', { status: 500, json: {} }, 'ambiguous'),
  ...[4, 17, 32, 613].map((code) => row('threads', `code ${code}`, graph(code), 'rate_limited')),
  row(
    'threads',
    'link limit',
    {
      status: 400,
      json: { error: { code: 100, error_user_msg: 'THREADS_API__LINK_LIMIT_EXCEEDED' } },
    },
    { kind: 'permanent', code: 'too_many_links' },
  ),
  row('youtube', '403 quotaExceeded', youtube(403, 'quotaExceeded'), 'rate_limited'),
  row('youtube', '400 uploadLimitExceeded', youtube(400, 'uploadLimitExceeded'), 'rate_limited'),
  row('youtube', '403 forbidden', youtube(403, 'forbidden'), 'permanent'),
  row(
    'tiktok',
    '403 spam_risk_too_many_posts',
    tiktok(403, 'spam_risk_too_many_posts'),
    'ambiguous',
  ),
  row('tiktok', '429 rate_limit_exceeded', tiktok(429, 'rate_limit_exceeded'), 'ambiguous'),
  row('linkedin video', '400 MEDIA_ASSET_WAITING_UPLOAD', linkedin('MEDIA_ASSET_WAITING_UPLOAD'), {
    kind: 'transient',
    detail: 'video_not_ready',
  }),
  row(
    'linkedin video',
    '400 MEDIA_ASSET_PROCESSING_FAILED',
    linkedin('MEDIA_ASSET_PROCESSING_FAILED'),
    { kind: 'permanent', code: 'video_processing_failed' },
  ),
  row('x_com', '402', { status: 402, json: {} }, { kind: 'permanent', code: 'credits_depleted' }),
];

async function answerOn(step: string, reply: readonly Answer[]): Promise<StepFailure> {
  if (PUBLISH_STEPS[step] !== undefined) {
    const [answer] = reply;
    if (answer === undefined || reply.length > 1) throw new Error(`${step} takes one answer`);
    return publishFailure(step, answer);
  }
  return { error: await failureFor(step, reply, 'public'), checkpoints: [] };
}

const isRefusal = (kind: Kind) => kind === 'transient' || kind === 'rate_limited';
const allRows = [...statusRows, ...codeRows];
const isUnproven = (error: ProviderError) => 'unproven' in error && error.unproven === true;

// The next try asks the network first, or the network doesn't say whether a post was made.
function leavesDoubt(key: string): boolean {
  const refusal = PUBLIC_REFUSALS[key];
  if (refusal === undefined) return false;
  return (
    refusal.basis === 'resend_rechecks' ||
    (refusal.basis === 'unverified' && refusal.kind === 'transient')
  );
}

describe('public-step refusals', () => {
  it('lists a documented basis or an open question for every resend after the send', () => {
    const resends = allRows.filter((r) => isRefusal(r.expected.kind));
    for (const r of resends) {
      const key = `${r.step}: ${r.answer}`;
      expect(refusalKind(key), key).toBe(r.expected.kind);
    }
    const used = new Set(resends.map((r) => `${r.step}: ${r.answer}`));
    for (const [key, refusal] of Object.entries(PUBLIC_REFUSALS)) {
      expect(used.has(key), `${key} matches no row`).toBe(true);
      expect(refusal.why.trim(), key).not.toBe('');
    }
  });

  it('keeps every deviation on a known provider with a reason', () => {
    for (const [key, { kind, why }] of Object.entries(PUBLIC_UNCONFIRMED)) {
      expect(AFTER_SEND_GUARDED.has(kind), key).toBe(true);
      expect(why.trim(), key).not.toBe('');
    }
    for (const [id, { why }] of Object.entries(PUBLIC_PERMANENT)) {
      expect(ids, id).toContain(id);
      expect(why.trim(), id).not.toBe('');
    }
  });

  it.each(
    statusRows.map((r) => [r.step, r.answer, r.yearOut ? ', reset a year out' : '', r] as const),
  )('%s: HTTP %s%s, body {}', async (_step, _answer, _reset, r) => {
    const { error } = await answerOn(r.step, r.reply);
    expect(error.kind).toBe(r.expected.kind);
    expect(isUnproven(error)).toBe(leavesDoubt(`${r.step}: ${r.answer}`));
    if (error.kind !== 'rate_limited') return;
    expect(Temporal.Instant.compare(error.resetAt, TEST_NOW)).toBeGreaterThanOrEqual(0);
    if (r.step === 'mastodon')
      expect(Temporal.Instant.compare(error.resetAt, KEY_WINDOW_RESET)).toBeLessThanOrEqual(0);
  });

  it.each([
    ['X-RateLimit-Reset', { 'x-ratelimit-reset': YEAR_OUT.toString() }],
    ['Retry-After', { 'retry-after': String(YEAR_S) }],
  ])('keeps a Mastodon resend inside the 1 h Idempotency-Key window (%s)', async (_, headers) => {
    const error = await failureFor('mastodon', [{ status: 429, json: {}, headers }], 'public');
    expect(error).toEqual({ kind: 'rate_limited', scope: 'account', resetAt: KEY_WINDOW_RESET });
  });

  it.each(codeRows.map((r) => [r.step, r.answer, r] as const))('%s: %s', async (_s, _a, r) => {
    const { error, checkpoints } = await answerOn(r.step, r.reply);
    expect(error).toMatchObject(r.expected);
    expect(isUnproven(error)).toBe(leavesDoubt(`${r.step}: ${r.answer}`));
    if (r.container === 'dropped') expect(checkpoints.at(-1)).toEqual({});
    if (r.container === 'kept') expect(checkpoints.at(-1)).toHaveProperty('container');
  });
});

describe('instagram 2207xxx off the public step', () => {
  const CONTAINER = '17900000000000001';

  it.each([
    [-2, 2207003],
    [-1, 2207053],
  ])('rebuilds the container after a create fails with %i/%i', async (code, subcode) => {
    const { settled, checkpoints } = await instagramImage({}, [
      { ...ig.createdAs(CONTAINER), ...graph(code, subcode) },
    ]);
    expect(settled.error).toMatchObject({ kind: 'transient' });
    expect(checkpoints.at(-1)).toEqual({});
  });

  it('fails a create with 9004/2207052 permanently', async () => {
    const { settled } = await instagramImage({}, [
      { ...ig.createdAs(CONTAINER), ...graph(9004, 2207052) },
    ]);
    expect(settled.error).toEqual({
      kind: 'permanent',
      code: 'media_fetch_failed',
      detail: '9004/2207052',
    });
  });

  it('fails a status ERROR with 2207052 permanently, without a new container', async () => {
    const { settled, checkpoints } = await instagramImage({ container: CONTAINER }, [
      ig.status(CONTAINER, 'ERROR', 'Error: 2207052'),
    ]);
    expect(settled.error).toEqual({
      kind: 'permanent',
      code: 'media_fetch_failed',
      detail: '2207052',
    });
    expect(checkpoints).toEqual([]);
  });
});
