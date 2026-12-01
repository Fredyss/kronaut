import { describe, expect, it } from 'vitest';
import { scriptedHttp, testBaseContext } from '../_kit/testing.ts';
import { telegramRuntime } from './runtime.ts';
import { APP, bodyOf, call, connect, failure, identify } from './testing.ts';

const CHANNEL = {
  id: -1001234567890,
  type: 'channel',
  title: 'Kronaut News',
  username: 'kronaut_news',
};
const ADMIN = { status: 'administrator', can_post_messages: true, user: { id: 123456 } };

describe('telegram bot identity', () => {
  it('reads the bot id and username with getMe', async () => {
    const outcome = await identify([call('getMe', { id: 123456, username: 'kronaut_bot' })]);
    expect(outcome.value).toEqual({ id: '123456', username: 'kronaut_bot' });
  });

  it('maps a revoked token to an app incident', async () => {
    const outcome = await identify([failure('getMe', 401, 'Unauthorized')]);
    expect(outcome.error).toEqual({ kind: 'app_config', code: 'bot_token_invalid' });
  });
});

describe('telegram channel connect', () => {
  it('connects a channel the bot may post to, with only ids in the credential', async () => {
    const outcome = await connect(
      [call('getChat', CHANNEL), call('getChatMember', ADMIN)],
      'https://t.me/kronaut_news',
    );
    expect(outcome.value).toEqual({
      credentials: { chatId: '-1001234567890', botId: '123456' },
      grantedScopes: [],
      providerAccountId: '-1001234567890',
      accountKind: 'channel',
      displayName: 'Kronaut News',
      handle: '@kronaut_news',
      profileUrl: 'https://t.me/kronaut_news',
    });
    expect(bodyOf(outcome.calls[0]?.body)).toEqual({ chat_id: '@kronaut_news' });
    expect(bodyOf(outcome.calls[1]?.body)).toEqual({ chat_id: -1001234567890, user_id: 123456 });
  });

  it('connects a private channel by id without a handle', async () => {
    const { username: _username, ...secret } = CHANNEL;
    const outcome = await connect(
      [call('getChat', secret), call('getChatMember', ADMIN)],
      '-1001234567890',
    );
    expect(outcome.value).toMatchObject({ displayName: 'Kronaut News' });
    expect(outcome.value).not.toHaveProperty('handle');
    expect(outcome.value).not.toHaveProperty('profileUrl');
  });

  it.each([
    ['an unknown chat', [failure('getChat', 400, 'Bad Request: chat not found')], 'chat_not_found'],
    ['a group', [call('getChat', { ...CHANNEL, type: 'supergroup' })], 'not_a_channel'],
    [
      'a bot without admin rights',
      [call('getChat', CHANNEL), call('getChatMember', { status: 'member' })],
      'bot_not_admin',
    ],
    [
      'an admin bot that may not post',
      [call('getChat', CHANNEL), call('getChatMember', { ...ADMIN, can_post_messages: false })],
      'bot_not_admin',
    ],
    [
      'a bot outside the channel',
      [call('getChat', CHANNEL), failure('getChatMember', 400, 'Bad Request: member not found')],
      'bot_not_admin',
    ],
  ])('refuses %s', async (_name, exchanges, code) => {
    expect((await connect(exchanges)).error).toEqual({ kind: 'permanent', code });
  });

  it('refuses a malformed chat and a missing bot token without a request', async () => {
    expect((await connect([], 'not a channel!')).error).toEqual({
      kind: 'permanent',
      code: 'chat_not_found',
    });
    const http = scriptedHttp([]);
    const { botToken: _token, ...app } = APP;
    await expect(
      telegramRuntime.connectChat(testBaseContext(http), { app, chat: '@kronaut_news' }),
    ).rejects.toMatchObject({ error: { kind: 'app_config', code: 'bot_token_missing' } });
  });

  it('passes a revoked token through as an app incident', async () => {
    const outcome = await connect([failure('getChat', 401, 'Unauthorized')]);
    expect(outcome.error).toEqual({ kind: 'app_config', code: 'bot_token_invalid' });
  });
});
