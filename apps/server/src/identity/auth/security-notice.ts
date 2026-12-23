import type { Database, TenantDb } from '@kronaut/db';
import type { Mailer, MailMessage } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { deferSecurityNotice, type SecurityNoticeJob } from '../../infrastructure/jobs/jobs.ts';

const CATALOGS = { en, sk, cs } as const;
const MAX_AGE = { hours: 24 } as const;
const PAUSE_DELAY = { minutes: 15 } as const;

const PayloadSchema = z.object({
  userId: z.uuid(),
  notice: z.literal('password_changed'),
  queuedAt: z.iso.datetime({ offset: true }),
});

export interface SecurityNoticeDeps {
  readonly db: Database;
  readonly mailer: Mailer | null;
  readonly logger: Logger;
}

interface Recipient {
  readonly email: string;
  readonly locale: string;
}

function catalogFor(locale: string) {
  return Object.hasOwn(CATALOGS, locale) ? CATALOGS[locale as keyof typeof CATALOGS] : en;
}

function passwordChangedMessage({ email, locale }: Recipient): MailMessage {
  const messages = catalogFor(locale);
  const paragraphs = [
    messages.password_notice_body({}),
    messages.password_notice_expected({}),
    messages.password_notice_unexpected({}),
  ];
  return {
    to: email,
    subject: messages.password_notice_subject({}),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}

function isExpired(job: SecurityNoticeJob, now: Temporal.Instant): boolean {
  const end = Temporal.Instant.from(job.queuedAt).add(MAX_AGE);
  return Temporal.Instant.compare(now, end) >= 0;
}

async function deferWhilePaused(
  trx: TenantDb,
  job: SecurityNoticeJob,
  now: Temporal.Instant,
): Promise<boolean> {
  const state = await sql<{ paused: boolean }>`select instance_paused() as paused`.execute(trx);
  if (state.rows[0]?.paused !== true) return false;
  await deferSecurityNotice(trx, job, now.add(PAUSE_DELAY));
  return true;
}

async function recipient(db: Database, userId: string): Promise<Recipient | null> {
  const user = await db.withActor({ kind: 'user', id: userId }, (trx) =>
    trx
      .selectFrom('users')
      .select(['email', 'ui_locale'])
      .where('id', '=', userId)
      .where('erased_at', 'is', null)
      .executeTakeFirst(),
  );
  return user?.email == null ? null : { email: user.email, locale: user.ui_locale };
}

async function send(deps: SecurityNoticeDeps, mailer: Mailer, job: SecurityNoticeJob) {
  const ids = { userId: job.userId };
  const now = Temporal.Now.instant();
  if (isExpired(job, now)) {
    deps.logger.warn(ids, 'security notice expired before it could be sent');
    return 'skipped';
  }
  if (await deps.db.withActor({ kind: 'system' }, (trx) => deferWhilePaused(trx, job, now))) {
    return 'skipped';
  }
  const to = await recipient(deps.db, job.userId);
  if (to === null) return 'skipped';
  const result = await mailer.send(passwordChangedMessage(to));
  if (result === 'rejected') deps.logger.warn(ids, 'security notice rejected');
  return result;
}

export function securityNoticeTask(deps: SecurityNoticeDeps): Task {
  return async (payload, { job }) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('security notice job payload is invalid');
      return;
    }
    if (deps.mailer === null) return;
    if ((await send(deps, deps.mailer, parsed.data)) !== 'transient') return;
    if (job.attempts < job.max_attempts) {
      throw new Error('security notice is waiting for a retry');
    }
    deps.logger.warn(
      { userId: parsed.data.userId },
      'security notice gave up after repeated transient failures',
    );
  };
}
