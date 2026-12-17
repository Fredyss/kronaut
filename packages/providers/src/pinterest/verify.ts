import { isProviderFailure, type PublishContext, type VerifyOutcome } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { callJson } from '../_kit/call.ts';
import { decideRecentMatch } from '../_kit/recent-match.ts';
import { pinterestId } from './boards.ts';
import { bodyFailure } from './errors.ts';
import { API_BASE } from './oauth.ts';
import { type Input, pinFields, pinState, pinUrl } from './pin.ts';

const PAGE_SIZE = '100';
const CLOCK_SKEW = Temporal.Duration.from({ seconds: 0 });

const boardPins = z.looseObject({
  items: z.array(
    z.looseObject({
      id: pinterestId,
      created_at: z.string().nullish(),
      title: z.string().nullish(),
      description: z.string().nullish(),
      link: z.string().nullish(),
      alt_text: z.string().nullish(),
    }),
  ),
});
type BoardPin = z.infer<typeof boardPins>['items'][number];

interface Expected {
  readonly title: string;
  readonly description: string;
  readonly link: string;
  readonly altText: string;
}

function comparable(text: string | null | undefined): string {
  return (text ?? '').normalize('NFC').trim();
}

// The docs don't say whether created_at carries an offset; a bare time is read as UTC.
function createdAt(value: string | null | undefined): Temporal.Instant | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return Temporal.Instant.from(value);
    return Temporal.PlainDateTime.from(value).toZonedDateTime('UTC').toInstant();
  } catch {
    return undefined;
  }
}

function matches(pin: BoardPin, expected: Expected): boolean {
  return (
    comparable(pin.title) === expected.title &&
    comparable(pin.description) === expected.description &&
    comparable(pin.link) === expected.link &&
    (expected.altText === '' || comparable(pin.alt_text) === expected.altText)
  );
}

async function readBoardPins(ctx: PublishContext, token: string, boardId: string) {
  const url = new URL(`${API_BASE}/boards/${boardId}/pins`);
  url.searchParams.set('page_size', PAGE_SIZE);
  const init = { headers: { Authorization: `Bearer ${token}` } };
  return (await callJson(ctx, 'none', { url, init, schema: boardPins }, bodyFailure)).items;
}

export async function verifyPin(ctx: PublishContext, input: Input): Promise<VerifyOutcome> {
  const sentAt = pinState.safeParse(input.state).data?.sentAt;
  const item = input.items[0];
  const boardId = pinterestId.safeParse(input.settings.boardId).data;
  if (sentAt === undefined || item === undefined || boardId === undefined)
    return { kind: 'inconclusive' };
  const fields = pinFields(input.settings, item);
  const expected = {
    title: comparable(fields.title),
    description: comparable(fields.description),
    link: comparable(fields.link),
    altText: comparable(fields.alt_text),
  };
  if (expected.title === '' && expected.description === '' && expected.link === '')
    return { kind: 'inconclusive' };
  try {
    const pins = await readBoardPins(ctx, input.credentials.accessToken, boardId);
    return decideRecentMatch(pins, {
      sentAt: Temporal.Instant.from(sentAt),
      clockSkew: CLOCK_SKEW,
      createdAt: (pin) => createdAt(pin.created_at),
      matches: (pin) => matches(pin, expected),
      found: (pin) => ({ kind: 'found', remoteId: pin.id, url: pinUrl(pin.id) }),
      absence: 'never',
    });
  } catch (error) {
    if (isProviderFailure(error)) return { kind: 'inconclusive' };
    throw error;
  }
}
