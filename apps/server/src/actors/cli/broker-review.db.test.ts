import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';

const SYSTEM: Actor = { kind: 'system' };
const CLI_PATH = join(import.meta.dirname, '..', '..', 'cli.ts');
const CANARY = 'canary-7f3a';
const SEALED = sql`${Buffer.from(CANARY)}, ${Buffer.from(CANARY)}, ${Buffer.from(CANARY)}, 1`;

let test: TestDatabase;
let owner: Database;
let app: Database;

function run(query: RawBuilder<unknown>): Promise<unknown> {
  return owner.withActor(SYSTEM, (trx) => query.execute(trx));
}

async function workspace(label: string): Promise<string> {
  return await provisionTestWorkspace(app, await createTestUser(app, label), label);
}

function review(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const env = { PATH: process.env.PATH ?? '', LANG: 'C', KRONAUT_DATABASE_URL: test.appUrl };
  return new Promise((resolve) => {
    execFile(process.execPath, [CLI_PATH, 'broker-review', ...args], { env }, (error, out, err) => {
      const code = error === null ? 0 : typeof error.code === 'number' ? error.code : -1;
      resolve({ code, out, err });
    });
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  app = createDatabase({ connectionString: test.appUrl });
});

afterAll(async () => {
  await owner?.destroy();
  await app?.destroy();
  await test?.stop();
});

it('lists where every stored secret goes, of closed workspaces too, without a secret', async () => {
  const empty =
    'Webhooks, by the server they go to (Settings → Webhooks shows the whole address):\n  none';
  expect((await review()).out).toContain(empty);
  const [first, closed] = [await workspace('first'), await workspace('closed')];
  await run(sql`
    insert into webhook_endpoints
      (workspace_id, url, events, secret_ciphertext, secret_nonce, secret_wrapped_dek, kek_version)
    values (${first}, ${`https://hooks.example.test:8443/${CANARY}?t=${CANARY}`}, '{post.completed}', ${SEALED}),
           (${closed}, 'https://closed.example.test/x', '{post.completed}', ${SEALED})`);
  await run(sql`
    insert into link_shorteners
      (workspace_id, provider, base_url, key_ciphertext, key_nonce, key_wrapped_dek, kek_version,
       aad_v)
    values (${closed}, 'kutt', 'https://links.example.test', ${SEALED}, 1)`);
  await run(sql`
    insert into provider_apps (provider, instance_host, client_id, workspace_id, status,
      client_secret_ciphertext, client_secret_nonce, client_secret_wrapped_dek, kek_version)
    values ('mastodon', ${'social.example.test\nServer apps:'}, 'server-client', null, 'active', ${SEALED}),
           ('linkedin', '', ${'own\n\u001b[2Jclient'}, ${first}, 'disabled', ${SEALED})`);
  await run(sql`update workspaces set deletion_requested_at = now() where id = ${closed}`);

  const { code, out, err } = await review();

  expect(err).toBe('');
  expect(code).toBe(0);
  expect(
    out,
  ).toBe(`Webhooks, by the server they go to (Settings → Webhooks shows the whole address):
  first (${first}): hooks.example.test:8443
  closed (${closed}): closed.example.test

Link shorteners, by the address their key goes to:
  closed (${closed}): https://links.example.test/

Server apps:
  mastodon social.example.test?Server apps:, server-client, active

Own apps of workspaces:
  first (${first}): linkedin, own??[2Jclient, disabled
`);
});

it('fails, and still lists the rest, when a workspace could not be read', async () => {
  const [broken, readable] = [await workspace('broken'), await workspace('readable')];
  await run(sql`alter table webhook_endpoints drop constraint webhook_endpoints_url_check`);
  await run(sql`
    insert into webhook_endpoints
      (workspace_id, url, events, secret_ciphertext, secret_nonce, secret_wrapped_dek, kek_version)
    values (${broken}, 'no address', '{post.completed}', ${SEALED}),
           (${readable}, 'https://readable.example.test/x', '{post.completed}', ${SEALED})`);

  const { code, out, err } = await review();
  await run(sql`delete from webhook_endpoints where workspace_id in (${broken}, ${readable})`);

  expect(code).toBe(1);
  expect(out).toContain('readable.example.test');
  expect(err).toContain(broken);
  expect(err).toContain('the list above is incomplete');
});

it('takes no arguments', async () => {
  expect((await review('all')).code).toBe(2);
});
