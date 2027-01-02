import * as csMail from '@kronaut/i18n/mail/messages/cs';
import * as enMail from '@kronaut/i18n/mail/messages/en';
import * as skMail from '@kronaut/i18n/mail/messages/sk';
import * as cs from '@kronaut/i18n/messages/cs';
import * as en from '@kronaut/i18n/messages/en';
import * as sk from '@kronaut/i18n/messages/sk';
import {
  CHANNEL_KINDS,
  notificationLine,
  providerName,
  reasonLabel,
} from '@kronaut/i18n/notifications';
import type { NotificationDto } from './list.ts';

const CATALOGS = { en, sk, cs } as const;
const MAIL = { en: enMail, sk: skMail, cs: csMail } as const;

const MANAGE_PATH = '/settings/notifications';

export type EmailItem = Pick<
  NotificationDto,
  'kind' | 'provider' | 'reason' | 'accountLabel' | 'postId' | 'excerpt' | 'videoUrl'
>;

export interface EmailInput {
  readonly locale: string;
  readonly item: EmailItem;
  readonly workspaceName: string;
  readonly publicBaseUrl: string;
}

export interface EmailContent {
  readonly subject: string;
  readonly text: string;
}

function localeOf(locale: string): keyof typeof CATALOGS {
  return Object.hasOwn(CATALOGS, locale) ? (locale as keyof typeof CATALOGS) : 'en';
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function notificationPath(item: EmailItem): string {
  if (CHANNEL_KINDS.has(item.kind)) return '/channels';
  if (item.postId !== null && item.excerpt !== null) {
    return `/posts/${encodeURIComponent(item.postId)}`;
  }
  return '/inbox';
}

// Where the network allows no cover, a person can't set one there either.
function videoLine(mail: (typeof MAIL)[keyof typeof MAIL], reason: string | null, url: string) {
  return reason === 'cover_not_allowed'
    ? mail.email_video_only({ url })
    : mail.email_video({ url });
}

export function buildNotificationEmail(input: EmailInput): EmailContent {
  const locale = localeOf(input.locale);
  const messages = CATALOGS[locale];
  const mail = MAIL[locale];
  const { item } = input;
  const account = item.accountLabel ?? providerName(messages, item.provider);
  const subject = oneLine(notificationLine(messages, item.kind, oneLine(account)));
  const url = new URL(notificationPath(item), input.publicBaseUrl).toString();
  const paragraphs = [
    subject,
    ...(item.reason === null ? [] : [reasonLabel(messages, item.reason)]),
    ...(item.excerpt === null || item.excerpt === ''
      ? []
      : [mail.email_post({ excerpt: item.excerpt })]),
    ...(item.videoUrl === null ? [] : [videoLine(mail, item.reason, item.videoUrl)]),
    mail.email_open({ url }),
    [
      '-- ',
      mail.email_footer({ workspace: oneLine(input.workspaceName) }),
      mail.email_manage({ url: new URL(MANAGE_PATH, input.publicBaseUrl).toString() }),
    ].join('\n'),
  ];
  return { subject, text: `${paragraphs.join('\n\n')}\n` };
}
