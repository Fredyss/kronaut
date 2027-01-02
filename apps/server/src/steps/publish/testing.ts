import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { contentHash } from '@kronaut/compose';
import { createKeyring, type Keyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { createMediaAccess } from '../../actors/media/access.ts';
import { createProviderRegistry, type ProviderRegistry } from '../../base/providers/providers.ts';
import type { RefreshDeps } from '../../broker-steps/refresh/refresh.ts';
import { saveCredential } from '../../infrastructure/credentials/credential-store.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { contentHashInput, resolveDestination } from '../../records/frozen-content/snapshot.ts';
import {
  startTestBroker,
  TEST_MEDIA_ORIGIN,
  type TestBroker,
  type TestBrokerOptions,
} from '../../testing/broker.ts';
import { type PublishDeps, publishDeps } from './task.ts';
import { FAKE_PROVIDER, type FakeProvider, fakeProvider } from './testing/fake.ts';
import { type SeedItem, seedSnapshot } from './testing/seed.ts';

export {
  FAKE_PROVIDER,
  FAKE_TEXT_MAX,
  type FakeProvider,
  fakeManifest,
  fakeProvider,
  fakeVerifyDefaults,
} from './testing/fake.ts';

export { SEED_TEXT } from './testing/seed.ts';

const SYSTEM: Actor = { kind: 'system' };
const CLI: Actor = { kind: 'cli' };

export interface Seeded {
  readonly destinationId: string;
  readonly postId: string;
  readonly accountId: string;
}

export interface SeedOptions {
  readonly text?: string;
  readonly deliveryMode?: 'auto' | 'reminder';
  readonly deadlineSeconds?: number;
  readonly accountId?: string;
  readonly appId?: string;
  // The id of a destination that was deleted, to make it again.
  readonly destinationId?: string;
  readonly schedulerId?: string;
  readonly attemptCount?: number;
  readonly provider?: string;
  readonly media?: readonly unknown[];
  readonly items?: readonly SeedItem[];
}

export interface SeedCredential {
  readonly value?: unknown;
  readonly accessExpiresAt?: Temporal.Instant;
  readonly refreshExpiresAt?: Temporal.Instant;
  readonly clientKeyId?: string;
  readonly provider?: string;
}

export interface PublishFixture {
  readonly owner: Database;
  readonly db: Database;
  readonly operator: Database;
  // The only login that may read or write what is sealed.
  readonly brokerDb: Database;
  readonly keyring: Keyring;
  readonly fake: FakeProvider;
  readonly deps: PublishDeps;
  readonly refreshDeps: RefreshDeps;
  readonly appId: string;
  readonly workspaceId: string;
  readonly ownerUserId: string;
  createUser(label: string): Promise<string>;
  createApp(clientId: string, provider?: string): Promise<string>;
  connectAccount(app: string, credential?: SeedCredential): Promise<string>;
  seed(options?: SeedOptions): Promise<Seeded>;
  readonly store: MediaStore;
  // Saves the file and answers how a snapshot names it.
  storeImage(bytes: Uint8Array, altText?: string | null): Promise<StoredImage>;
  // A second broker over the same database, for a test with other networks or limits.
  publishWith(
    options: { readonly providers: ProviderRegistry } & Partial<TestBrokerOptions>,
  ): PublishDeps;
  stop(): Promise<void>;
}

export type StoredImage = Awaited<ReturnType<typeof imageRef>>;

function imageRef(assetId: string, bytes: Uint8Array, altText: string | null) {
  return {
    assetId,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    kind: 'image',
    mime: 'image/png',
    bytes: bytes.byteLength,
    altText,
    aiGenerated: false,
    transform: null,
  };
}

export interface FixtureUrls {
  readonly ownerUrl: string;
  readonly appUrl: string;
  readonly operatorUrl: string;
  readonly brokerUrl: string;
}

// What the broker wrote down about each part, working state included, which the app's role can't read.
export function sendsOf(owner: Database, destinationId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_sends')
      .select(['position', 'role', 'state', 'provider_state', 'send_id', 'run_id', 'attempt_id'])
      .select(['remote_id', 'remote_url', 'refusal', 'basis', 'anchor', 'resent'])
      .select(['rendered_text', 'rendered_sha256', 'content_hash', 'settings', 'media'])
      .where('destination_id', '=', destinationId)
      .orderBy('position')
      .execute(),
  );
}

export async function startPublishFixture(
  test: FixtureUrls,
  slug: string,
  keyring: Keyring = createKeyring(new Map([[1, randomBytes(32)]])),
): Promise<PublishFixture> {
  const owner = createDatabase({ connectionString: test.ownerUrl });
  const db = createDatabase({ connectionString: test.appUrl });
  const operator = createDatabase({ connectionString: test.operatorUrl });
  const brokerDb = createDatabase({ connectionString: test.brokerUrl });
  let appId = '';
  let ownerUserId = '';
  let workspaceId = '';

  async function createUser(label: string): Promise<string> {
    return await db.withActor(SYSTEM, async (trx) => {
      const result = await sql<{ id: string }>`
        select auth_create_user(${`${label}@example.test`}, ${`${label}@example.test`},
                                ${`User ${label}`}, 'hash', 'en') as id
      `.execute(trx);
      return result.rows[0]?.id ?? '';
    });
  }

  async function createApp(clientId: string, provider = FAKE_PROVIDER): Promise<string> {
    const id = randomUUID();
    await operator.withActor(CLI, (trx) =>
      trx.insertInto('provider_apps').values({ id, provider, client_id: clientId }).execute(),
    );
    return id;
  }

  async function connectAccount(app: string, credential: SeedCredential = {}): Promise<string> {
    const actor: Actor = { kind: 'user', id: ownerUserId };
    return await brokerDb.withTenant(workspaceId, actor, async (trx) => {
      const { id } = await trx
        .insertInto('social_accounts')
        .values({
          workspace_id: workspaceId,
          provider: credential.provider ?? FAKE_PROVIDER,
          provider_app_id: app,
          provider_account_id: `fake-${randomUUID()}`,
          account_kind: 'profile',
          display_name: 'Fake account',
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      await saveCredential(trx, keyring, {
        workspaceId,
        socialAccountId: id,
        kind: 'oauth',
        value: credential.value ?? { token: 'fake-token' },
        grantedScopes: [],
        accessExpiresAt: credential.accessExpiresAt,
        refreshExpiresAt: credential.refreshExpiresAt,
        clientKeyId: credential.clientKeyId,
      });
      return id;
    });
  }

  async function accountFor({ provider, appId: app = appId }: SeedOptions): Promise<string> {
    if (provider === undefined) return await connectAccount(app);
    return await connectAccount(await createApp(`app-${provider}`, provider), { provider });
  }

  async function seed(options: SeedOptions = {}): Promise<Seeded> {
    const accountId = options.accountId ?? (await accountFor(options));
    const deliveryMode = options.deliveryMode ?? 'auto';
    const actor: Actor = { kind: 'user', id: options.schedulerId ?? ownerUserId };
    return await db.withTenant(workspaceId, actor, async (trx) => {
      const post = await trx
        .insertInto('posts')
        .values({ workspace_id: workspaceId, origin: 'ui' })
        .returning('id')
        .executeTakeFirstOrThrow();
      const variant = await trx
        .insertInto('post_variants')
        .values({ workspace_id: workspaceId, post_id: post.id, is_default: true })
        .returning('id')
        .executeTakeFirstOrThrow();
      const snapshot = seedSnapshot({ postId: post.id, variantId: variant.id, accountId }, options);
      const resolved = resolveDestination(snapshot, {
        socialAccountId: accountId,
        publishType: 'post',
      });
      const hash = Buffer.from(await contentHash(contentHashInput(resolved)));
      await trx
        .insertInto('post_revisions')
        .values({
          workspace_id: workspaceId,
          post_id: post.id,
          post_version: 1,
          snapshot: JSON.stringify(snapshot),
          snapshot_v: 1,
          content_hash: hash,
          content_hash_v: 1,
          reason: 'schedule',
        })
        .execute();
      await trx
        .insertInto('revision_destinations')
        .values({
          workspace_id: workspaceId,
          post_id: post.id,
          post_version: 1,
          social_account_id: accountId,
          publish_type: 'post',
          variant_id: variant.id,
          content_hash: hash,
        })
        .execute();
      const dest = await trx
        .insertInto('post_destinations')
        .values({
          ...(options.destinationId === undefined ? {} : { id: options.destinationId }),
          workspace_id: workspaceId,
          post_id: post.id,
          variant_id: variant.id,
          social_account_id: accountId,
          provider: options.provider ?? FAKE_PROVIDER,
          publish_type: 'post',
          delivery_mode: deliveryMode,
          selection_source: 'manual',
          account_label: 'Fake account',
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('post_destinations')
        .set({
          state: 'scheduled',
          version: 2,
          frozen_at: sql<Date>`now()`,
          frozen_post_version: 1,
          content_hash: hash,
          content_hash_v: 1,
          scheduled_local: sql<string>`(now() at time zone 'Europe/Bratislava')`,
          scheduled_tz: 'Europe/Bratislava',
          tzdb_version: process.versions.tz ?? null,
          scheduled_at: sql<Date>`now()`,
          run_at: sql<Date>`now() - interval '1 second'`,
          deadline_at: sql<Date>`now() + make_interval(secs => ${options.deadlineSeconds ?? 3600})`,
          attempt_count: options.attemptCount ?? 0,
        })
        .where('workspace_id', '=', workspaceId)
        .where('id', '=', dest.id)
        .execute();
      return { destinationId: dest.id, postId: post.id, accountId };
    });
  }
  const store = createLocalStore(join(tmpdir(), `kronaut-test-${randomUUID()}`));

  async function storeImage(bytes: Uint8Array, altText: string | null = null) {
    const key = randomBytes(32).toString('hex');
    const id = randomUUID();
    const ref = imageRef(id, bytes, altText);
    const sha256 = Buffer.from(ref.sha256, 'hex');
    await store.put(key, bytes, sha256);
    await db.withTenant(workspaceId, { kind: 'user', id: ownerUserId }, (trx) =>
      trx
        .insertInto('media_assets')
        .values({
          id,
          workspace_id: workspaceId,
          kind: 'image',
          state: 'ready',
          storage_key: key,
          sha256,
          mime: ref.mime,
          bytes: String(ref.bytes),
        })
        .execute(),
    );
    return ref;
  }

  const brokers: TestBroker[] = [];
  const logger = pino({ level: 'silent' });
  const publicBaseUrl = 'https://app.example.test';
  function publishWith({ providers, ...options }: Parameters<PublishFixture['publishWith']>[0]) {
    const broker = startTestBroker(test.brokerUrl, {
      keyring,
      logger,
      publicBaseUrl,
      ...options,
      providers,
      files: { store, ...options.files },
    });
    brokers.push(broker);
    return publishDeps({
      db,
      broker: broker.client,
      providers,
      media: createMediaAccess({
        db,
        signingKey: randomBytes(32),
        mediaBaseUrl: new URL(TEST_MEDIA_ORIGIN),
        clock: () => Temporal.Now.instant(),
      }),
      store,
      logger,
      workerId: 'publish-test',
    });
  }

  await installJobQueue(test.ownerUrl, owner);
  appId = await createApp('fake-client');
  ownerUserId = await createUser('publisher');
  workspaceId = await db.withActor({ kind: 'user', id: ownerUserId }, async (trx) => {
    const result = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization('Org', 'Workspace', ${slug}, 'Europe/Bratislava')
    `.execute(trx);
    return result.rows[0]?.workspace_id ?? '';
  });
  const fake = fakeProvider();
  const providers = createProviderRegistry(
    [fake.manifest],
    [fake.runtime],
    () => ({}) as HttpClient,
  );
  const deps = publishWith({ providers });
  const refreshDeps: RefreshDeps = {
    db: brokerDb,
    keyring,
    providers,
    publicBaseUrl,
    logger,
    now: () => Temporal.Now.instant(),
    workerId: 'refresh-test',
  };
  return {
    owner,
    db,
    operator,
    brokerDb,
    keyring,
    fake,
    deps,
    refreshDeps,
    appId,
    workspaceId,
    ownerUserId,
    createUser,
    createApp,
    connectAccount,
    seed,
    store,
    storeImage,
    publishWith,
    async stop() {
      await Promise.all(brokers.map((broker) => broker.stop()));
      await brokerDb.destroy();
      await db.destroy();
      await operator.destroy();
      await owner.destroy();
    },
  };
}
