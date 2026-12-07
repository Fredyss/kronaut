import { describe, expect, it } from 'vitest';
import { TEST_NOW } from '../_kit/testing.ts';
import { PUBLISH_ID, run, SENT_AT, STATUS_URL, status, TOKEN, tiktokError } from './testing.ts';

const state = { publishId: PUBLISH_ID, sentAt: SENT_AT };
const poll = (exchanges: Parameters<typeof run>[1]) => run('poll', exchanges, { state });
const verify = (exchanges: Parameters<typeof run>[1], size = 10) =>
  run('verify', exchanges, { state, size });

describe('tiktok poll', () => {
  it('asks for the status of the stored publish id', async () => {
    const { calls } = await poll([status({ status: 'PROCESSING_UPLOAD' })]);
    expect(calls[0]).toMatchObject({
      method: 'POST',
      url: STATUS_URL,
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ publish_id: PUBLISH_ID }),
    });
  });

  it('publishes with the public post id, read without losing int64 digits', async () => {
    const { result } = await run(
      'poll',
      [
        {
          method: 'POST',
          url: STATUS_URL,
          text: '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[7311234567890123456]},"error":{"code":"ok"}}',
        },
      ],
      { state },
    );
    expect(result).toEqual({ kind: 'published', remoteId: '7311234567890123456' });
  });

  it('publishes a post only the creator can see under its publish id', async () => {
    const { result } = await poll([
      status({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: [] }),
    ]);
    expect(result).toEqual({ kind: 'published', remoteId: PUBLISH_ID });
  });

  it.each(['PROCESSING_UPLOAD', 'PROCESSING_DOWNLOAD', 'SEND_TO_USER_INBOX', 'SOMETHING_NEW'])(
    'keeps waiting on %s',
    async (value) => {
      const { result } = await poll([status({ status: value })]);
      expect(result).toEqual({ kind: 'pending', pollAfterMs: 30_000 });
    },
  );

  it.each([
    ['internal', { kind: 'transient', detail: 'failed/internal' }],
    [
      'spam_risk_too_many_posts',
      { kind: 'rate_limited', scope: 'account', resetAt: TEST_NOW.add({ hours: 24 }) },
    ],
    ['auth_removed', { kind: 'auth_revoked' }],
    ['spam_risk_text', { kind: 'permanent', code: 'spam_risk_text' }],
    [
      'spam_risk_user_banned_from_posting',
      { kind: 'permanent', code: 'spam_risk_user_banned_from_posting' },
    ],
    ['duration_check_failed', { kind: 'permanent', code: 'duration_check_failed' }],
    ['Not A Code!', { kind: 'permanent', code: 'publish_failed' }],
  ] as const)('maps a FAILED %s', async (reason, expected) => {
    const { error } = await poll([status({ status: 'FAILED', fail_reason: reason })]);
    expect(error).toEqual(expected);
  });

  it('refuses to poll without a publish id', async () => {
    const { error } = await run('poll', [], { state: {} });
    expect(error).toEqual({ kind: 'permanent', code: 'state_invalid' });
  });
});

describe('tiktok verify', () => {
  it('finds a completed post', async () => {
    const { result } = await verify([
      status({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: ['7311234567890123456'] }),
    ]);
    expect(result).toEqual({ kind: 'found', remoteId: '7311234567890123456' });
  });

  it.each([
    ['an internal failure TikTok calls retryable', { status: 'FAILED', fail_reason: 'internal' }],
  ])('reports %s as absent', async (_, data) => {
    const { result } = await verify([status(data)]);
    expect(result).toEqual({ kind: 'absent' });
  });

  it.each([
    ['a failure TikTok says not to retry', { status: 'FAILED', fail_reason: 'spam_risk_text' }],
    ['an upload that never got every byte', { status: 'PROCESSING_UPLOAD', uploaded_bytes: 4 }],
    ['a complete upload still processing', { status: 'PROCESSING_UPLOAD', uploaded_bytes: 10 }],
    ['an upload with no byte count', { status: 'PROCESSING_UPLOAD' }],
    ['processing', { status: 'PROCESSING_DOWNLOAD' }],
  ])('stays inconclusive on %s', async (_, data) => {
    const { result } = await verify([status(data)]);
    expect(result).toEqual({ kind: 'inconclusive' });
  });

  it('stays inconclusive when the status read fails', async () => {
    const { result } = await verify([tiktokError(500, 'internal_error', STATUS_URL)]);
    expect(result).toEqual({ kind: 'inconclusive' });
  });

  it('stays inconclusive without a publish id', async () => {
    const { result, calls } = await run('verify', [], { state: { sentAt: SENT_AT } });
    expect(result).toEqual({ kind: 'inconclusive' });
    expect(calls).toHaveLength(0);
  });
});
