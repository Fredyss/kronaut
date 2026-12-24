import type { MailMessage } from '@kronaut/egress/smtp';
import { catalogFor, type Recipient } from '../security-notice.ts';

export function setupLinkMessage({ email, locale }: Recipient, url: string): MailMessage {
  const messages = catalogFor(locale);
  const paragraphs = [
    messages.setup_link_body({}),
    messages.setup_link_open({ url }),
    messages.setup_link_expiry({}),
    messages.setup_link_unexpected({}),
  ];
  return {
    to: email,
    subject: messages.setup_link_subject({}),
    text: `${paragraphs.join('\n\n')}\n`,
  };
}
