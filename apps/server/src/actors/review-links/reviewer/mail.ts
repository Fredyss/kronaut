import type { Mailer, MailMessage } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import type { Logger } from 'pino';

const CATALOGS = { en, sk, cs } as const;

const REVIEW_PAGE_PATH = '/review';

export interface ReviewMailDeps {
  readonly mailer: Mailer | null;
  readonly publicBaseUrl: string;
}

export interface Addressed {
  readonly to: string;
  readonly language: string | null;
  readonly workspace: string;
}

function catalogFor(language: string | null) {
  return language !== null && Object.hasOwn(CATALOGS, language)
    ? CATALOGS[language as keyof typeof CATALOGS]
    : en;
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

// The token rides in the fragment, so it never reaches a server log or a Referer header.
export function inviteMessage(
  addressed: Addressed,
  token: string,
  publicBaseUrl: string,
): MailMessage {
  const messages = catalogFor(addressed.language);
  const workspace = oneLine(addressed.workspace);
  const url = `${new URL(REVIEW_PAGE_PATH, publicBaseUrl).toString()}#${token}`;
  const paragraphs = [
    messages.review_invite_body({ workspace }),
    messages.review_invite_open({ url }),
    messages.review_invite_private({}),
  ];
  return {
    to: addressed.to,
    subject: messages.review_invite_subject({ workspace }),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}

export function codeMessage(addressed: Addressed, code: string): MailMessage {
  const messages = catalogFor(addressed.language);
  const workspace = oneLine(addressed.workspace);
  const paragraphs = [messages.review_code_body({ code }), messages.review_code_expiry({})];
  return {
    to: addressed.to,
    subject: messages.review_code_subject({ workspace }),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}

export async function sendReviewMail(
  deps: ReviewMailDeps,
  message: MailMessage,
  logger: Logger,
): Promise<boolean> {
  if (deps.mailer === null) return false;
  const result = await deps.mailer.send(message);
  if (result !== 'sent') logger.warn({ result }, 'review link email not sent');
  return result === 'sent';
}
