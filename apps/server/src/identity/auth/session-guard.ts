import type { Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { checkSameOrigin } from '../../base/http/caller/same-host.ts';
import { type SessionRecord, slideSession, slideTarget } from './session.ts';

export interface SessionRequest {
  readonly request: Request;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export async function guardSession(
  db: Database,
  origin: string,
  record: SessionRecord,
  req: SessionRequest,
): Promise<void> {
  const { request, now, logger } = req;
  checkSameOrigin(origin, request);
  if (slideTarget(record, now) !== null) {
    try {
      await slideSession(db, record, now);
    } catch (err) {
      logger.warn({ err }, 'session idle extension failed');
    }
  }
}
