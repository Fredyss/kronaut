import { type ProviderError, ProviderFailure, type StepEffect } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { BodyFailure } from '../_kit/call.ts';
import { permanent as permanentFailure } from '../_kit/failure.ts';
import { guardPublicFailure, type PublicRefusal } from '../_kit/public-refusal.ts';
import { failureForStatus } from '../_kit/status-failure.ts';

const DUPLICATE = /duplicate/i;
const ERROR_CODE = /^[A-Z][A-Z_]{0,63}$/;
const PERMANENT_STATUS: ReadonlyMap<number, string> = new Map([
  [400, 'invalid_request'],
  [403, 'permission_missing'],
]);

const WAITING_UPLOAD = 'MEDIA_ASSET_WAITING_UPLOAD';

const PUBLIC_REFUSALS: readonly PublicRefusal[] = [
  { kind: 'rate_limited', status: 429, basis: { kind: 'documented', fact: 'L11 pf:369' } },
  {
    kind: 'transient',
    status: 400,
    code: WAITING_UPLOAD,
    basis: {
      kind: 'unverified',
      question: 'pf:380 lists 400 MEDIA_ASSET_WAITING_UPLOAD: was no post created?',
    },
  },
];

const envelope = z.looseObject({
  status: z.number().optional(),
  serviceErrorCode: z.number().int().optional(),
  code: z.string().optional(),
  message: z.string().optional(),
});
type Envelope = z.infer<typeof envelope>;

export function nextUtcMidnight(now: Temporal.Instant): Temporal.Instant {
  return now
    .toZonedDateTimeISO('UTC')
    .toPlainDate()
    .add({ days: 1 })
    .toZonedDateTime('UTC')
    .toInstant();
}

function detailOf(status: number, body: Envelope | undefined): string {
  const code = body?.code;
  return code !== undefined && ERROR_CODE.test(code) ? `${status}/${code}` : `http_${status}`;
}

function permanent(code: string, detail: string): ProviderError {
  return { kind: 'permanent', code, detail };
}

function rejection(status: number, body: Envelope | undefined): ProviderError | undefined {
  const known = PERMANENT_STATUS.get(status);
  if (known !== undefined) return permanent(known, detailOf(status, body));
  if (status !== 422) return undefined;
  return DUPLICATE.test(body?.message ?? '')
    ? { kind: 'duplicate' }
    : permanent('unprocessable', detailOf(status, body));
}

function unexplained(
  status: number,
  body: Envelope | undefined,
  effect: StepEffect,
): ProviderError {
  const detail = detailOf(status, body);
  if (effect === 'public') return { kind: 'ambiguous', detail };
  if (status === 413) return permanent('image_too_large', detail);
  if (status === 409) return { kind: 'transient', detail };
  return permanent('unexpected_status', detail);
}

function parsedEnvelope(text: string): Envelope | undefined {
  try {
    return envelope.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
}

export function failureFromBody(
  status: number,
  text: string,
  context: { readonly effect: StepEffect; readonly now: Temporal.Instant },
): ProviderFailure {
  const body = parsedEnvelope(text);
  const { effect, now } = context;
  return new ProviderFailure(
    failureForStatus(status, effect, {
      rateLimited: () => ({
        kind: 'rate_limited',
        scope: 'account',
        resetAt: nextUtcMidnight(now),
      }),
      known: () => rejection(status, body),
      publicRefusals: PUBLIC_REFUSALS,
      unauthorized: () => ({ kind: 'auth_revoked' }),
      clientError: () => unexplained(status, body, effect),
      serverDetail: detailOf(status, body),
      otherStatus: () => unexplained(status, body, effect),
    }),
  );
}

export function videoRejection(status: number, text: string): ProviderFailure | undefined {
  if (status !== 400) return undefined;
  if (text.includes(WAITING_UPLOAD)) {
    const error: ProviderError = { kind: 'transient', detail: 'video_not_ready' };
    const answer = { status, code: WAITING_UPLOAD };
    return new ProviderFailure(guardPublicFailure(error, answer, PUBLIC_REFUSALS));
  }
  if (text.includes('MEDIA_ASSET_PROCESSING_FAILED'))
    return permanentFailure('video_processing_failed');
  return undefined;
}

export const bodyFailure: BodyFailure = ({ status }, text, effect, now) =>
  failureFromBody(status, text, { effect, now });
