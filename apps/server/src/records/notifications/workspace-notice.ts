import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { MailMessage } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { deleteAfter } from '../../base/workspaces/open.ts';
import {
  enqueueWorkspaceNotice,
  type WorkspaceNoticeJob,
} from '../../infrastructure/jobs/workspace-jobs.ts';
import type { EmailDeps } from './email.ts';

const SYSTEM: Actor = { kind: 'system' };
const CATALOGS = { en, sk, cs } as const;
const PAUSE_DELAY = { minutes: 15 } as const;
const EXPORTS_PAGE = '/settings/workspace-data';
// Someone without an open workspace reaches this one too.
const CLOSED_PAGE = '/settings/account';

const Notified = z.object({ workspaceId: z.uuid(), userId: z.uuid() });
const PayloadSchema = z.discriminatedUnion('notice', [
  Notified.extend({ notice: z.literal('export_ready'), exportId: z.uuid() }),
  Notified.extend({ notice: z.literal('deletion_requested') }),
]);

export interface WorkspaceNoticeDeps {
  readonly db: Database;
  readonly email: Pick<EmailDeps, 'mailer' | 'publicBaseUrl'> | null;
  readonly logger: Logger;
}

interface Owner {
  readonly email: string;
  readonly locale: string;
  readonly workspace: string;
}

type Write = (publicBaseUrl: string) => MailMessage;

// Owners hear of a file that is already gone too: whoever took it could have deleted it right after.
async function exportNotice(
  trx: TenantDb,
  job: Extract<WorkspaceNoticeJob, { notice: 'export_ready' }>,
): Promise<Write | null> {
  const { rows } = await sql<Owner & { readonly gone: boolean }>`
    select p.email, p.ui_locale as locale, w.name as workspace,
           e.state = 'expired' or e.expires_at <= now() as gone
      from workspace_member_profiles() p
      join workspaces w on w.id = ${job.workspaceId}::uuid
      join workspace_exports e on e.workspace_id = w.id and e.id = ${job.exportId}::uuid
     where p.user_id = ${job.userId}::uuid and p.role = 'owner' and p.email is not null
       and e.state in ('ready','expired') and w.deletion_requested_at is null
  `.execute(trx);
  const [to] = rows;
  return to === undefined ? null : (base) => exportMessage(to, `${base}${EXPORTS_PAGE}`);
}

function localeOf({ locale }: Owner): keyof typeof CATALOGS {
  return Object.hasOwn(CATALOGS, locale) ? (locale as keyof typeof CATALOGS) : 'en';
}

function exportMessage(to: Owner & { readonly gone: boolean }, url: string): MailMessage {
  const { workspace } = to;
  const text = CATALOGS[localeOf(to)];
  const paragraphs = to.gone
    ? [text.export_gone_body({ workspace }), text.export_gone_unexpected({ url })]
    : [
        text.export_ready_body({ workspace }),
        text.export_ready_open({ url }),
        text.export_ready_expiry({}),
        text.export_ready_unexpected({}),
      ];
  return {
    to: to.email,
    subject: to.gone
      ? text.export_gone_subject({ workspace })
      : text.export_ready_subject({ workspace }),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}

type Closed = Owner & { readonly requested: Date; readonly timezone: string };

// Nobody hears of a deletion that has been undone in the meantime.
async function deletionNotice(trx: TenantDb, job: WorkspaceNoticeJob): Promise<Write | null> {
  const { rows } = await sql<Closed>`
    select p.email, p.ui_locale as locale, w.name as workspace, w.timezone,
           w.deletion_requested_at as requested
      from workspace_member_profiles() p
      join workspaces w on w.id = ${job.workspaceId}::uuid
     where p.user_id = ${job.userId}::uuid and p.role = 'owner' and p.email is not null
       and w.deletion_requested_at is not null
  `.execute(trx);
  const [to] = rows;
  return to === undefined ? null : (base) => deletionMessage(to, `${base}${CLOSED_PAGE}`);
}

function deletionMessage(to: Closed, url: string): MailMessage {
  const { workspace } = to;
  const locale = localeOf(to);
  const text = CATALOGS[locale];
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: to.timezone,
  }).format(deleteAfter(to.requested).epochMilliseconds);
  const paragraphs = [
    text.deletion_requested_body({ workspace, date }),
    text.deletion_requested_closed({}),
    text.deletion_requested_undo({ url }),
    text.deletion_requested_unexpected({}),
  ];
  return {
    to: to.email,
    subject: text.deletion_requested_subject({ workspace }),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}

async function prepare(
  { db }: WorkspaceNoticeDeps,
  job: WorkspaceNoticeJob,
): Promise<Write | null> {
  return await db.withTenant(job.workspaceId, SYSTEM, async (trx) => {
    const state = await sql<{ paused: boolean }>`select instance_paused() as paused`.execute(trx);
    if (state.rows[0]?.paused === true) {
      await enqueueWorkspaceNotice(trx, job, Temporal.Now.instant().add(PAUSE_DELAY));
      return null;
    }
    return job.notice === 'export_ready'
      ? await exportNotice(trx, job)
      : await deletionNotice(trx, job);
  });
}

export function workspaceNoticeTask(deps: WorkspaceNoticeDeps): Task {
  return async (payload, { job }) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('workspace notice job payload is invalid');
      return;
    }
    if (deps.email === null) return;
    const write = await prepare(deps, parsed.data);
    if (write === null) return;
    const result = await deps.email.mailer.send(write(deps.email.publicBaseUrl));
    if (result === 'sent') return;
    if (result === 'transient' && job.attempts < job.max_attempts) {
      throw new Error('workspace notice is waiting for a retry');
    }
    deps.logger.warn({ ...parsed.data, result }, 'workspace notice was not sent');
  };
}
