import { describe, expect, it } from 'vitest';
import { assertPublicSendOrder } from '../_kit/testing.ts';
import { telegramManifest } from './manifest.ts';
import { APP, bodyOf, CREDENTIALS, call, publish } from './testing.ts';

const SENT = call('sendMessage', { message_id: 42, chat: { id: -1001234567890 }, date: 1 });

describe('telegram publish', () => {
  it('sends the text as plain text with a link preview and a sound', async () => {
    const outcome = await publish([SENT]);
    expect(outcome.value).toEqual({
      kind: 'published',
      remoteId: '42',
      url: 'https://t.me/kronaut_news/42',
    });
    expect(bodyOf(outcome.calls[0]?.body)).toEqual({
      chat_id: CREDENTIALS.chatId,
      text: 'Hello *world*',
      link_preview_options: { is_disabled: false },
      disable_notification: false,
    });
    assertPublicSendOrder(outcome.events, telegramManifest);
    expect(outcome.checkpoints.at(-1)).toMatchObject({ message: { id: '42' } });
  });

  it('gives a private channel no post URL', async () => {
    const outcome = await publish([SENT], { account: { providerAccountId: CREDENTIALS.chatId } });
    expect(outcome.value).toEqual({ kind: 'published', remoteId: '42' });
  });

  it('returns a message it already sent without sending again', async () => {
    const outcome = await publish([], { state: { message: { id: '41' } } });
    expect(outcome.value).toMatchObject({ remoteId: '41' });
    expect(outcome.events).toEqual([]);
  });

  it('refuses media and a missing bot token before any step', async () => {
    const media = { id: 'm1', sha256: 'x', mime: 'image/png', bytes: 1, aiGenerated: false };
    const withMedia = await publish([], { item: { media: [media] } });
    expect(withMedia.error).toEqual({ kind: 'permanent', code: 'media_unsupported' });
    const { botToken: _token, ...app } = APP;
    const withoutToken = await publish([], { app });
    expect(withoutToken.error).toEqual({ kind: 'app_config', code: 'bot_token_missing' });
    expect(withoutToken.events).toEqual([]);
  });
});
