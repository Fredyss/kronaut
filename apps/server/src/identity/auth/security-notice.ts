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
import {
  deferSecurityNotice,
  SECURITY_NOTICES,
  type SecurityNotice,
  type SecurityNoticeJob,
} from '../../infrastructure/jobs/security-notice-jobs.ts';
import { type FirstPasswordDeps, firstPasswordLink } from './first-password.ts';

const CATALOGS = { en, sk, cs } as const;
type Catalog = (typeof CATALOGS)[keyof typeof CATALOGS];

const MAX_AGE = { hours: 24 } as const;
const PAUSE_DELAY = { minutes: 15 } as const;

const PayloadSchema = z.object({
  userId: z.uuid(),
  notice: z.enum(SECURITY_NOTICES),
  queuedAt: z.iso.datetime({ offset: true }),
});

export interface SecurityNoticeDeps {
  readonly db: Database;
  readonly mailer: Mailer | null;
  readonly logger: Logger;
  readonly firstPassword: FirstPasswordDeps;
}

export interface Recipient {
  readonly email: string;
  readonly locale: string;
}

export function catalogFor(locale: string): Catalog {
  return Object.hasOwn(CATALOGS, locale) ? CATALOGS[locale as keyof typeof CATALOGS] : en;
}

interface NoticeText {
  readonly subject: string;
  readonly paragraphs: readonly string[];
}

type PlainNotice = Exclude<SecurityNotice, 'first_password'>;

const TEXTS: Readonly<Record<PlainNotice, (messages: Catalog) => NoticeText>> = {
  password_changed: (messages) => ({
    subject: messages.password_notice_subject({}),
    paragraphs: [
      messages.password_notice_body({}),
      messages.password_notice_expected({}),
      messages.password_notice_unexpected({}),
    ],
  }),
  wrong_codes: (messages) => ({
    subject: messages.wrong_codes_notice_subject({}),
    paragraphs: [
      messages.wrong_codes_notice_body({}),
      messages.wrong_codes_notice_expected({}),
      messages.wrong_codes_notice_unexpected({}),
    ],
  }),
  codes_switched_off: (messages) => ({
    subject: messages.codes_off_notice_subject({}),
    paragraphs: [
      messages.codes_off_notice_body({}),
      messages.codes_off_notice_expected({}),
      messages.codes_off_notice_unexpected({}),
    ],
  }),
  second_factor_added: (messages) => ({
    subject: messages.factor_added_notice_subject({}),
    paragraphs: [
      messages.factor_added_notice_body({}),
      messages.factor_added_notice_expected({}),
      messages.factor_added_notice_unexpected({}),
    ],
  }),
  second_factor_replaced: (messages) => ({
    subject: messages.factor_replaced_notice_subject({}),
    paragraphs: [
      messages.factor_replaced_notice_body({}),
      messages.factor_replaced_notice_expected({}),
      messages.factor_replaced_notice_unexpected({}),
    ],
  }),
  second_factor_removed: (messages) => ({
    subject: messages.factor_removed_notice_subject({}),
    paragraphs: [
      messages.factor_removed_notice_body({}),
      messages.factor_removed_notice_expected({}),
      messages.factor_removed_notice_unexpected({}),
    ],
  }),
  first_passkey_added: (messages) => ({
    subject: messages.passkey_added_notice_subject({}),
    paragraphs: [
      messages.first_passkey_notice_body({}),
      messages.first_passkey_notice_expected({}),
      messages.first_passkey_notice_unexpected({}),
    ],
  }),
  passkey_added: (messages) => ({
    subject: messages.passkey_added_notice_subject({}),
    paragraphs: [
      messages.passkey_added_notice_body({}),
      messages.passkey_added_notice_expected({}),
      messages.passkey_added_notice_unexpected({}),
    ],
  }),
  passkey_removed: (messages) => ({
    subject: messages.passkey_removed_notice_subject({}),
    paragraphs: [
      messages.passkey_removed_notice_body({}),
      messages.passkey_removed_notice_expected({}),
      messages.passkey_removed_notice_unexpected({}),
    ],
  }),
  last_passkey_removed: (messages) => ({
    subject: messages.last_passkey_removed_notice_subject({}),
    paragraphs: [
      messages.last_passkey_removed_notice_body({}),
      messages.last_passkey_removed_notice_expected({}),
      messages.last_passkey_removed_notice_unexpected({}),
    ],
  }),
  app_added: (messages) => ({
    subject: messages.app_added_notice_subject({}),
    paragraphs: [
      messages.app_added_notice_body({}),
      messages.app_added_notice_expected({}),
      messages.app_added_notice_unexpected({}),
    ],
  }),
  app_removed: (messages) => ({
    subject: messages.app_removed_notice_subject({}),
    paragraphs: [
      messages.app_removed_notice_body({}),
      messages.app_removed_notice_expected({}),
      messages.app_removed_notice_unexpected({}),
    ],
  }),
  recovery_codes_renewed: (messages) => ({
    subject: messages.codes_renewed_notice_subject({}),
    paragraphs: [
      messages.codes_renewed_notice_body({}),
      messages.codes_renewed_notice_expected({}),
      messages.codes_renewed_notice_unexpected({}),
    ],
  }),
  second_factor_cleared: (messages) => ({
    subject: messages.factor_cleared_notice_subject({}),
    paragraphs: [
      messages.factor_cleared_notice_body({}),
      messages.factor_cleared_notice_expected({}),
      messages.factor_cleared_notice_unexpected({}),
    ],
  }),
};

function firstPasswordText(messages: Catalog, url: string): NoticeText {
  return {
    subject: messages.first_password_subject({}),
    paragraphs: [
      messages.first_password_body({}),
      messages.first_password_open({ url }),
      messages.first_password_again({}),
      messages.first_password_expiry({}),
      messages.first_password_private({}),
    ],
  };
}

async function noticeText(
  { db, firstPassword }: SecurityNoticeDeps,
  { userId, notice }: SecurityNoticeJob,
  messages: Catalog,
): Promise<NoticeText | null> {
  if (notice !== 'first_password') return TEXTS[notice](messages);
  const now = Temporal.Now.instant();
  const url = await db.withActor({ kind: 'user', id: userId }, (trx) =>
    firstPasswordLink(trx, firstPassword, { userId, now }),
  );
  return url === null ? null : firstPasswordText(messages, url);
}

function mail({ email }: Recipient, { subject, paragraphs }: NoticeText): MailMessage {
  return { to: email, subject, text: `${paragraphs.join('\n\n')}\n` };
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
  const text = await noticeText(deps, job, catalogFor(to.locale));
  if (text === null) return 'skipped';
  const result = await mailer.send(mail(to, text));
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
