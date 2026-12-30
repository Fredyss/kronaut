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
import {
  enqueueWorkspaceNotice,
  WORKSPACE_NOTICES,
  type WorkspaceNoticeJob,
} from '../../infrastructure/jobs/workspace-jobs.ts';
import type { EmailDeps } from './email.ts';

const SYSTEM: Actor = { kind: 'system' };
const CATALOGS = { en, sk, cs } as const;
const PAUSE_DELAY = { minutes: 15 } as const;
const PAGE = '/settings/workspace-data';

const PayloadSchema = z.object({
  workspaceId: z.uuid(),
  userId: z.uuid(),
  notice: z.enum(WORKSPACE_NOTICES),
  exportId: z.uuid(),
});

export interface WorkspaceNoticeDeps {
  readonly db: Database;
  readonly email: Pick<EmailDeps, 'mailer' | 'publicBaseUrl'> | null;
  readonly logger: Logger;
}

interface Recipient {
  readonly email: string;
  readonly locale: string;
  readonly workspace: string;
  readonly gone: boolean;
}

// Owners hear of a file that is already gone too: whoever took it could have deleted it right after.
async function recipient(trx: TenantDb, job: WorkspaceNoticeJob): Promise<Recipient | null> {
  const { rows } = await sql<Recipient>`
    select p.email, p.ui_locale as locale, w.name as workspace,
           e.state = 'expired' or e.expires_at <= now() as gone
      from workspace_member_profiles() p
      join workspaces w on w.id = ${job.workspaceId}::uuid
      join workspace_exports e on e.workspace_id = w.id and e.id = ${job.exportId}::uuid
     where p.user_id = ${job.userId}::uuid and p.role = 'owner' and p.email is not null
       and e.state in ('ready','expired')
  `.execute(trx);
  return rows[0] ?? null;
}

function message(to: Recipient, publicBaseUrl: string): MailMessage {
  const { workspace } = to;
  const text = Object.hasOwn(CATALOGS, to.locale)
    ? CATALOGS[to.locale as keyof typeof CATALOGS]
    : en;
  const url = `${publicBaseUrl}${PAGE}`;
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

async function prepare(
  { db }: WorkspaceNoticeDeps,
  job: WorkspaceNoticeJob,
): Promise<Recipient | null> {
  return await db.withTenant(job.workspaceId, SYSTEM, async (trx) => {
    const state = await sql<{ paused: boolean }>`select instance_paused() as paused`.execute(trx);
    if (state.rows[0]?.paused === true) {
      await enqueueWorkspaceNotice(trx, job, Temporal.Now.instant().add(PAUSE_DELAY));
      return null;
    }
    return await recipient(trx, job);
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
    const to = await prepare(deps, parsed.data);
    if (to === null) return;
    const result = await deps.email.mailer.send(message(to, deps.email.publicBaseUrl));
    if (result === 'sent') return;
    if (result === 'transient' && job.attempts < job.max_attempts) {
      throw new Error('workspace notice is waiting for a retry');
    }
    deps.logger.warn({ ...parsed.data, result }, 'workspace notice was not sent');
  };
}
