import { decodePublicId, encodePublicId } from '@kronaut/core';
import { invalid } from '../../base/http/issues.ts';

// Where a page ended. New comments come first, so the place holds more than an id.
export interface Place {
  readonly isNew: boolean;
  readonly writtenAt: Date;
  readonly id: string;
}

const SHAPE = /^([nr])\.([0-9]{1,15})\.(acmt_[0-9a-z]{26})$/;

export function encodePlace({ isNew, writtenAt, id }: Place): string {
  const rank = isNew ? 'n' : 'r';
  return `${rank}.${writtenAt.getTime()}.${encodePublicId('audienceComment', id)}`;
}

export function decodePlace(cursor: string): Place {
  const [, rank, ms, publicId] = SHAPE.exec(cursor) ?? [];
  const id = publicId === undefined ? null : decodePublicId('audienceComment', publicId);
  if (id === null) throw invalid([{ path: 'query.cursor', code: 'invalid_cursor' }]);
  return { isNew: rank === 'n', writtenAt: new Date(Number(ms)), id };
}
