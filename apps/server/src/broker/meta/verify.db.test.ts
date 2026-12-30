import { createHmac, randomBytes } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { replaceAppSecret } from '../../actors/cli/provider-app-secret.ts';
import { registerSecretApp } from '../../actors/cli/provider-apps.ts';
import { askBroker } from '../../base/broker/ask.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';

const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
let test: TestDatabase;
let operator: Database;
let broker: TestBroker;

beforeAll(async () => {
  test = await startTestDatabase();
  operator = createDatabase({ connectionString: test.operatorUrl });
  broker = startTestBroker(test.brokerUrl, { keyring });
});

afterAll(async () => {
  await broker?.stop();
  await operator?.destroy();
  await test?.stop();
});

function verify(secret: string) {
  const payload = { algorithm: 'HMAC-SHA256', user_id: '10203' };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
  return askBroker(broker.client, 'meta.verify', {
    provider: 'facebook',
    signedRequest: `${signature}.${encoded}`,
  });
}

it('follows a replaced secret within a second or so', async () => {
  const deps = { db: operator, keyring, logger: pino({ level: 'silent' }) };
  await registerSecretApp(deps, 'facebook', 'fb-client', 'first-app-secret');
  expect(await verify('first-app-secret')).toEqual({ kind: 'valid', subjectId: '10203' });
  await replaceAppSecret(deps, 'facebook', { clientSecret: 'second-app-secret' });
  await sleep(1100);
  expect(await verify('second-app-secret')).toEqual({ kind: 'valid', subjectId: '10203' });
  expect(await verify('first-app-secret')).toEqual({ kind: 'invalid' });
});
