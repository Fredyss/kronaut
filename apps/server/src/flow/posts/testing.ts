import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodePublicId, encodePublicId, type PostTypeSpec } from '@kronaut/core';
import { createKeyring, type Keyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database, type TenantDb } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { Mailer, MailMessage } from '@kronaut/egress/smtp';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { type Logger, pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import type { BrokerClient } from '../../base/broker/client.ts';
import {
  type Auth,
  BASE,
  createTestInstance,
  createTestUser,
  insertTestGrant,
  loginAs,
  randomGrantToken,
  requestAs,
} from '../../base/http/testing.ts';
import { createProviderRegistry } from '../../base/providers/providers.ts';
import { saveCredential } from '../../infrastructure/credentials/credential-store.ts';
import { cronTasks } from '../../infrastructure/jobs/cron-items.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import {
  parseSnapshot,
  publishItems,
  resolveDestination,
} from '../../records/frozen-content/snapshot.ts';
import { type PublishDeps, publishDeps, runPublish } from '../../steps/publish/task.ts';
import {
  FAKE_PROVIDER,
  type FakeProvider,
  type FixtureUrls,
  fakeManifest,
  fakeProvider,
} from '../../steps/publish/testing.ts';
import type { PostDto } from './read/dto.ts';

export const mailbox: MailMessage[] = [];
let mailFails = false;

export function failMail(fails: boolean): void {
  mailFails = fails;
}

const testMailer: Mailer = {
  send: (message) => {
    if (mailFails) return Promise.resolve('transient');
    mailbox.push(message);
    return Promise.resolve('sent');
  },
  close: () => undefined,
};

export {
  type Auth,
  BASE,
  errorOf,
  PASSWORD,
} from '../../base/http/testing.ts';

export const SYSTEM: Actor = { kind: 'system' };
export const CLI: Actor = { kind: 'cli' };
const GRANT_TOKEN = `kro_${'a'.repeat(16)}_${'b'.repeat(32)}`;
export const TZ = 'Europe/Bratislava';
export const MANUAL_PROVIDER = 'fake_manual';
export const NO_REPEAT_PROVIDER = 'fake_no_repeat';
export const VIDEO_PROVIDER = 'fake_video';
const PRESET_PROVIDERS: ReadonlySet<string> = new Set([
  'instagram',
  'pinterest',
  'threads',
  'youtube',
]);

function withVideo(postType: PostTypeSpec): PostTypeSpec {
  const video = {
    mimes: ['video/mp4'],
    maxBytes: 1_000_000,
    minDurationMs: 0,
    maxDurationMs: 60_000,
  };
  return { ...postType, media: { ...postType.media, video } };
}

export let keyring: Keyring;
export let fake: FakeProvider;
export let providers: ReturnType<typeof createProviderRegistry>;
export let owner: Database;
export let db: Database;
export let app: Hono;
export let broker: BrokerClient;
export let store: MediaStore;
let brokerDb: Database | undefined;
export let workspaceId: string;
export let ownerId: string;
export let ownerAuth: Auth;
export let viewerAuth: Auth;
export const grantAuth: Auth = { bearer: GRANT_TOKEN };
export let accountA: string;
export let accountB: string;
let appId: string;
let grantKey: Uint8Array;
export let recoveryKey: Uint8Array;
export let readyMedia: string;
export let processingMedia: string;

export function doc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

export function createUser(label: string): Promise<string> {
  return createTestUser(db, label);
}

export function login(label: string): Promise<Auth> {
  return loginAs(app, label);
}

export async function insertAccount(
  label: string,
  ws: string = workspaceId,
  provider: string = FAKE_PROVIDER,
): Promise<string> {
  return await db.withTenant(ws, { kind: 'user', id: ownerId }, async (trx) => {
    const { id } = await trx
      .insertInto('social_accounts')
      .values({
        workspace_id: ws,
        provider,
        provider_app_id: appId,
        provider_account_id: `fake-${label}`,
        account_kind: 'profile',
        display_name: label,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await saveCredential(trx, keyring, {
      workspaceId: ws,
      socialAccountId: id,
      kind: 'oauth',
      value: { token: 'fake-token' },
      grantedScopes: [],
    });
    return encodePublicId('socialAccount', id);
  });
}

export async function insertMedia(state: 'ready' | 'processing'): Promise<string> {
  const ready = state === 'ready';
  const bytes = randomBytes(10);
  const sha256 = createHash('sha256').update(bytes).digest();
  const key = randomBytes(32).toString('hex');
  if (ready) await store.put(key, bytes, sha256);
  return await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: workspaceId, kind: 'image', state, storage_key: key },
        ...(ready ? { sha256, mime: 'image/png', bytes: String(bytes.byteLength) } : {}),
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return encodePublicId('media', id);
  });
}

export async function callWithKey(
  method: 'POST' | 'GET' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  auth: Auth,
  { body, key }: { readonly body?: unknown; readonly key: string },
): Promise<Response> {
  const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/${path}`;
  return await requestAs(app, auth, { method, url, body, key });
}

export async function call(
  method: 'POST' | 'GET' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  auth: Auth,
  body?: unknown,
): Promise<Response> {
  return await callWithKey(method, path, auth, { body, key: randomUUID() });
}

export async function create(auth: Auth, body: unknown): Promise<PostDto> {
  const response = await call('POST', 'posts', auth, body);
  expect(response.status).toBe(201);
  return (await response.json()) as PostDto;
}

export function draft(accountId: string = accountA) {
  return { items: [{ doc: doc('Ahoj') }], destinations: [{ accountId, publishType: 'post' }] };
}

export function internal(publicId: string): string {
  const id = decodePublicId('post', publicId);
  if (id === null) throw new Error(`not a post id: ${publicId}`);
  return id;
}

export async function startPosts(
  test: FixtureUrls,
  logger: Logger = pino({ level: 'silent' }),
  clock: () => Temporal.Instant = () => Temporal.Now.instant(),
  outbound?: HttpClient,
): Promise<void> {
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  const operator = createDatabase({ connectionString: test.operatorUrl });
  await installJobQueue(test.ownerUrl, owner);
  keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  store = createLocalStore(join(tmpdir(), `kronaut-test-${randomUUID()}`), TEST_SEALING);
  fake = fakeProvider();
  providers = createProviderRegistry(
    [
      fake.manifest,
      { ...fakeManifest, id: MANUAL_PROVIDER, manualOnly: true },
      { ...fakeManifest, id: NO_REPEAT_PROVIDER, noRepeats: true, warnDuplicateText: true },
      {
        ...fakeManifest,
        id: VIDEO_PROVIDER,
        get postTypes() {
          const post = fake.manifest.postTypes.map(withVideo);
          return [...post, ...post.map((postType) => ({ ...postType, id: 'story' }))];
        },
      },
      ...manifests.filter(({ id }) => PRESET_PROVIDERS.has(id)),
    ],
    [
      fake.runtime,
      { ...fake.runtime, id: MANUAL_PROVIDER },
      { ...fake.runtime, id: NO_REPEAT_PROVIDER },
      { ...fake.runtime, id: VIDEO_PROVIDER },
      ...runtimes.filter(({ id }) => PRESET_PROVIDERS.has(id)),
    ],
    () => ({}) as HttpClient,
  );
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
  const instance = createTestInstance({
    db,
    brokerDb,
    keyring,
    providers,
    store,
    logger,
    clock,
    cronTasks: cronTasks(true),
    mailer: testMailer,
    instanceAdmins: ['owner@example.test'],
    ...(outbound === undefined ? {} : { feedHttp: outbound, shortenerHttp: outbound }),
  });
  ({ app, broker } = instance);
  grantKey = instance.deps.keys.grant;
  recoveryKey = instance.deps.keys.recoveryCode;

  ownerId = await createUser('owner');
  const viewerId = await createUser('viewer');
  workspaceId = await db.withActor({ kind: 'user', id: ownerId }, async (trx) => {
    const result = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization('Org', 'Workspace', 'ws-posts', 'Europe/Bratislava')
    `.execute(trx);
    return result.rows[0]?.workspace_id ?? '';
  });
  appId = randomUUID();
  await operator.withActor(CLI, (trx) =>
    trx
      .insertInto('provider_apps')
      .values({ id: appId, provider: FAKE_PROVIDER, client_id: 'fake-client' })
      .execute(),
  );
  await operator.destroy();
  await owner.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: viewerId, role: 'viewer' })
      .execute();
    await insertGrantRow(trx, GRANT_TOKEN, {
      scopes: ['posts:read', 'posts:draft', 'posts:schedule'],
    });
  });
  accountA = await insertAccount('Account A');
  accountB = await insertAccount('Account B');
  readyMedia = await insertMedia('ready');
  processingMedia = await insertMedia('processing');
  ownerAuth = await login('owner');
  viewerAuth = await login('viewer');
}

export interface GrantSpec {
  readonly scopes: readonly string[];
  readonly accounts?: readonly string[];
  readonly brands?: readonly string[];
  readonly sponsorUserId?: string;
}

async function insertGrantRow(trx: TenantDb, token: string, spec: GrantSpec): Promise<void> {
  const accounts = spec.accounts ?? [];
  const grantId = await insertTestGrant(trx, grantKey, token, {
    workspaceId,
    sponsorUserId: spec.sponsorUserId ?? ownerId,
    scopes: spec.scopes,
    restricted: spec.accounts !== undefined || spec.brands !== undefined,
  });
  for (const brand of spec.brands ?? []) {
    await trx
      .insertInto('access_scopes')
      .values({
        workspace_id: workspaceId,
        grant_id: grantId,
        brand_id: decodePublicId('brand', brand) ?? '',
      })
      .execute();
  }
  for (const account of accounts) {
    await trx
      .insertInto('access_scopes')
      .values({
        workspace_id: workspaceId,
        grant_id: grantId,
        social_account_id: decodePublicId('socialAccount', account) ?? '',
      })
      .execute();
  }
}

export async function insertGrant(spec: GrantSpec): Promise<Auth> {
  const token = randomGrantToken();
  await owner.withActor(CLI, (trx) => insertGrantRow(trx, token, spec));
  return { bearer: token };
}

export async function stopPosts(): Promise<void> {
  await db?.destroy();
  await owner?.destroy();
  await brokerDb?.destroy();
  brokerDb = undefined;
}

export function publishing(overrides: Partial<PublishDeps> = {}): PublishDeps {
  return publishDeps({
    db,
    broker,
    providers,
    media: { signedUrl: () => Promise.reject(new Error('no media in these tests')) },
    store,
    logger: pino({ level: 'silent' }),
    workerId: 'posts-test',
    ...overrides,
  });
}

// Publishes a scheduled destination now, as its job would when the time comes.
export async function publishNow(
  destinationId: string,
  overrides?: Partial<PublishDeps>,
): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set run_at = now() - interval '1 second' where id = ${destinationId}`.execute(
      trx,
    ),
  );
  await runPublish(publishing(overrides), { workspaceId, id: destinationId });
}

function isUnambiguous(local: Temporal.PlainDateTime): boolean {
  try {
    local.toZonedDateTime(TZ, { disambiguation: 'reject' });
    return true;
  } catch {
    return false;
  }
}

// Near a DST change the wall time can be repeated or skipped, which the schedule records as
// non-exact; step past it so the tests behave the same on every night of the year.
export function inMinutes(minutes: number): string {
  let local = Temporal.Now.zonedDateTimeISO(TZ)
    .add({ minutes })
    .toPlainDateTime()
    .round({ smallestUnit: 'minute', roundingMode: 'floor' });
  while (!isUnambiguous(local)) local = local.add({ hours: Math.sign(minutes) || 1 });
  return local.toString();
}

export function scheduleCall(
  post: PostDto,
  body: object,
  auth: Auth = ownerAuth,
): Promise<Response> {
  return call('POST', `posts/${post.id}/schedule`, auth, {
    expectedVersion: post.version,
    ...body,
  });
}

export async function scheduled(
  post: PostDto,
  scheduleLocal: string = inMinutes(120),
): Promise<PostDto> {
  const response = await scheduleCall(post, { mode: 'instant', scheduleLocal, scheduleTz: TZ });
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

export function requestCall(post: PostDto, body: object = {}, auth: Auth = ownerAuth) {
  return call('POST', `posts/${post.id}/approval-requests`, auth, {
    expectedVersion: post.version,
    ...body,
  });
}

export async function requested(
  post: PostDto,
  body: object = {},
  auth: Auth = ownerAuth,
): Promise<PostDto> {
  const response = await requestCall(post, body, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

export function revisionsOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_revisions')
      .select(['post_version', 'reason'])
      .where('post_id', '=', internal(post.id))
      .orderBy('post_version')
      .execute(),
  );
}

export async function jobRunAt(destinationId: string): Promise<Date | undefined> {
  const result = await owner.withActor(CLI, (trx) =>
    sql<{ run_at: Date }>`
      select run_at from graphile_worker.jobs where key = ${`dest:${destinationId}`}
    `.execute(trx),
  );
  return result.rows[0]?.run_at;
}

let savedTextSerial = 0;

export async function savedText(text: string): Promise<{ readonly id: string }> {
  savedTextSerial += 1;
  const response = await call('POST', 'saved-texts', ownerAuth, {
    name: `Text ${savedTextSerial}`,
    doc: doc(text),
  });
  expect(response.status).toBe(201);
  return (await response.json()) as { id: string };
}

export function signCall(savedTextId: string | null, accountId: string) {
  return call('PUT', `channels/${accountId}/saved-text`, ownerAuth, { savedTextId });
}

export async function sign(savedTextId: string | null, accountId: string = accountA) {
  expect((await signCall(savedTextId, accountId)).status).toBe(200);
}

export async function fetched(post: PostDto) {
  return (await (await call('GET', `posts/${post.id}`, ownerAuth)).json()) as PostDto;
}

export async function rendered(post: PostDto) {
  const { snapshot } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations as d')
      .innerJoin('post_revisions as r', (join) =>
        join
          .onRef('r.workspace_id', '=', 'd.workspace_id')
          .onRef('r.post_id', '=', 'd.post_id')
          .onRef('r.post_version', '=', 'd.frozen_post_version'),
      )
      .select('r.snapshot')
      .where('d.post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
  const parsed = parseSnapshot(snapshot);
  const [destination] = parsed.destinations;
  if (destination === undefined) throw new Error('the snapshot has no destination');
  const key = { socialAccountId: destination.socialAccountId, publishType: 'post' };
  return { destination, items: publishItems(resolveDestination(parsed, key)) };
}

export function texts({ items }: Awaited<ReturnType<typeof rendered>>) {
  return items.map((item) => item.text);
}
