import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { manifests } from '@kronaut/providers/manifests';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MASTODON_HOST } from '../channels/testing.ts';
import { signatureOf } from '../webhooks/sign.ts';
import { keepSecret, OTHER_SERVER, sent } from './testing/network.ts';
import {
  begun,
  connected,
  connectInput,
  deliveryOf,
  duePost,
  newWebhook,
  type Party,
  type Person,
  person,
  runInput,
  shortenerOf,
  storedShortener,
} from './testing/party.ts';
import {
  ask,
  client,
  expectNoSecret,
  expectSecretsAtHome,
  forget,
  startMisuse,
  stopMisuse,
  stored,
} from './testing/rig.ts';

const REFUSED = { kind: 'refused', reason: 'invalid_request' };
const OWN_KUTT = 'https://links.example.org';
const NEW_KUTT = 'https://links.other.example.org';
const FIXED = manifests.filter(
  ({ auth }) => auth.connect === 'redirect' && auth.instanceScoped !== true,
);

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startMisuse(test);
});

afterAll(async () => {
  await stopMisuse();
  await test?.stop();
});

const kuttOf = (me: Person, baseUrl: string, apiKey: string | null) => ({
  ...shortenerOf(me, apiKey),
  ...{ provider: 'kutt' as const, baseUrl },
});

async function withKutt(label: string) {
  const me = await person(label);
  const key = keepSecret(`kutt-CANARY-${me.name}`, me.name, new URL(OWN_KUTT).host);
  await ask(me.name, 'shortener.save', { ...kuttOf(me, OWN_KUTT, key), who: me.who });
  const replaces = await storedShortener(me);
  forget();
  return { me, key, moved: { ...kuttOf(me, NEW_KUTT, null), replaces } };
}

function signersOf(webhooks: readonly Party['webhook'][]): string[][] {
  return sent.map(({ headers, body }) => {
    const message = {
      id: headers['webhook-id'] ?? '',
      timestamp: Number(headers['webhook-timestamp']),
      body,
    };
    const signatures = headers['webhook-signature']?.split(' ') ?? [];
    return signatures.map((signature) => {
      const signer = webhooks.find(({ secret }) => signatureOf(secret, message) === signature);
      return signer?.secret ?? `unknown signer of ${signature}`;
    });
  });
}

async function deliver(me: Person, webhook: Party['webhook']) {
  const delivery = await deliveryOf(me, webhook);
  forget();
  return await ask(me.name, 'webhook.deliver', delivery);
}

describe('the shortener at another address', () => {
  it('never gets the stored key', async () => {
    const { me, moved } = await withKutt('moved');
    const before = await stored(me.workspaceId, me.userId);
    expect(await ask(me.name, 'shortener.check', moved)).toEqual({ result: 'key_required' });
    const saved = await ask(me.name, 'shortener.save', { ...moved, who: me.who });
    expect(saved).toEqual({ result: 'key_required' });
    expect(sent).toEqual([]);
    expect(await stored(me.workspaceId, me.userId)).toEqual(before);
    expectNoSecret('the shortener');
  });

  it('gets only the key that came with the address', async () => {
    const { me, key, moved } = await withKutt('rekeyed');
    const { host } = new URL(NEW_KUTT);
    const apiKey = keepSecret(`kutt-CANARY-new-${me.name}`, me.name, host);
    await ask(me.name, 'shortener.check', { ...moved, apiKey });
    expect(sent.map((request) => request.host)).toEqual([host]);
    expect(expectSecretsAtHome('shortener.check', me.name)).toEqual([apiKey]);
    const saved = await ask(me.name, 'shortener.save', { ...moved, apiKey, who: me.who });
    expect(saved).toEqual({ result: 'saved' });

    const replaces = await storedShortener(me);
    forget();
    await ask(me.name, 'shortener.check', { ...moved, replaces });
    expect(sent.map((request) => request.host)).toEqual([host]);
    expect(expectSecretsAtHome('shortener.check', me.name)).toEqual([apiKey]);
    expect(sent.some(({ text }) => text.includes(key))).toBe(false);
  });
});

describe('a webhook at another address', () => {
  it('is signed with the secret made for that address, and no older one', async () => {
    const me = await person('hook');
    const first = await newWebhook(me, 'https://old.example.org/in');
    const ref = { workspaceId: me.workspaceId, endpointId: first.endpointId, who: me.who };
    const rotated = await ask(me.name, 'webhook.rotate', ref);
    if (rotated.kind !== 'secret') throw new Error(rotated.kind);
    const second = { ...first, secret: keepSecret(rotated.secret, me.name) };
    await deliver(me, second);
    expect(sent.map(({ url }) => url)).toEqual([first.url]);
    expect(signersOf([first, second])).toEqual([[second.secret, first.secret]]);

    const url = 'https://new.example.org/in';
    const changed = await ask(me.name, 'webhook.change_url', { ...ref, url });
    if (changed.kind !== 'secret') throw new Error(changed.kind);
    const third = { ...first, secret: keepSecret(changed.secret, me.name), url };
    expect([first.secret, second.secret]).not.toContain(third.secret);
    expectNoSecret('webhook.change_url', [third.secret]);
    await deliver(me, third);
    expect(sent.map((request) => request.url)).toEqual([url]);
    expect(signersOf([first, second, third])).toEqual([[third.secret]]);
    expect(expectSecretsAtHome('webhook.deliver', me.name)).toEqual([]);
    expectNoSecret('webhook.deliver');
  });
});

describe('a network at another server', () => {
  it.each(FIXED.map(({ id }) => id))(
    '%s has one address, so the app names none (SEC-07)',
    async (id) => {
      const me = await person('fixed');
      forget();
      const input = connectInput(me, id, OTHER_SERVER);
      expect(await client.call('channel.connect_start', input)).toEqual(REFUSED);
      expect(sent).toEqual([]);
    },
  );

  it.each([
    'https://other.example.org',
    'other.example.org/oauth',
    'other.example.org:8443',
    'user@other.example.org',
    'OTHER.example.org',
    '',
  ])('refuses %j, which is no bare server name (SEC-07)', async (server) => {
    const me = await person('bare');
    forget();
    const input = connectInput(me, 'mastodon', server);
    expect(await client.call('channel.connect_start', input)).toEqual(REFUSED);
    expect(sent).toEqual([]);
  });

  it.each([OTHER_SERVER, null])(
    'never gets the code of a connect with the first one (%s)',
    async (instanceHost) => {
      const me = await person('switched');
      const finish = await begun(me, 'mastodon', MASTODON_HOST);
      forget();
      const answer = await ask(me.name, 'channel.connect_finish', { ...finish, instanceHost });
      expect(answer).toMatchObject({ kind: 'failed', code: 'state_invalid' });
      expect(sent).toEqual([]);
      expectNoSecret('channel.connect_finish');
    },
  );

  it('gets the secrets of its own channel only, when a workspace is on two servers', async () => {
    const me = await person('both');
    forget();
    for (const server of [MASTODON_HOST, OTHER_SERVER]) {
      const channel = await connected(me, 'mastodon', server);
      const post = await duePost(me, channel);
      const ran = await ask(me.name, 'publish.run', runInput(me, post));
      expect(ran).toMatchObject({ kind: 'settled' });
      const { workspaceId } = me;
      const { accountId } = channel;
      await ask(me.name, 'channel.capabilities', { workspaceId, accountId });
      await ask(me.name, 'channel.disconnect', { workspaceId, accountId, who: me.who });
      await ask(me.name, 'channel.revoke', { workspaceId, accountId });
    }
    const used = expectSecretsAtHome('the two servers', me.name);
    for (const { host } of [{ host: 'social' }, { host: 'other' }]) {
      expect(used.some((secret) => secret.endsWith(`_mastodon_${host}`))).toBe(true);
    }
    expectNoSecret('the two servers');
  });
});
