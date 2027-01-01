import { randomBytes, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring, type Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { Mailer } from '@kronaut/egress/smtp';
import { createLocalStore, createStaging, type MediaStore, type Staging } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { type Logger, pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import { createMediaSigner, type MediaSigner } from '../../actors/media/access.ts';
import { type ExportFiles, exportFilesIn } from '../../actors/workspace-export/files.ts';
import { API_BODY_LIMITS, API_SIGN_IN, apiRoutes } from '../../api-routes.ts';
import { hashGrantToken } from '../../identity/auth/grant.ts';
import { hashPassword } from '../../identity/auth/password.ts';
import { SESSION_COOKIE } from '../../identity/auth/session.ts';
import { type DeletionLog, deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import type { CronTask } from '../../infrastructure/jobs/cron-tasks.ts';
import { brokerHandlers } from '../../start-broker.ts';
import { testFiles } from '../../testing/broker.ts';
import { type BrokerClient, createBrokerClient, inProcess } from '../broker/client.ts';
import { createDispatch } from '../broker/dispatch.ts';
import { createProviderRegistry, type ProviderRegistry } from '../providers/providers.ts';
import type { AccessGate } from './caller/access.ts';
import { createHttpApp, deriveHttpKeys, type HttpDeps, type HttpKeys } from './pipeline/kernel.ts';
import type { RateLimits } from './rate-limit/limit.ts';
import type { BoundRoute } from './request.ts';

export const BASE = 'https://kronaut.example.test';
export const PASSWORD = 'correct horse battery';

const NOWHERE = '/nonexistent';
const UNLIMITED: RateLimits = { grantPerMinute: 1_000_000, publicPerMinute: 1_000_000 };

export type Auth = { readonly cookie: string } | { readonly bearer: string };

interface ErrorResponse {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: { path: string; code: string }[];
  };
}

export interface TestInstanceOptions {
  readonly db: Database;
  readonly keys?: HttpKeys;
  readonly keyring?: Keyring;
  readonly providers?: ProviderRegistry;
  readonly store?: MediaStore;
  readonly signer?: MediaSigner;
  readonly staging?: Staging;
  readonly exportFiles?: ExportFiles;
  readonly deletionLog?: DeletionLog;
  readonly logger?: Logger;
  readonly clock?: () => Temporal.Instant;
  readonly cronTasks?: readonly CronTask[];
  readonly instanceAdmins?: readonly string[];
  readonly access?: AccessGate;
  readonly feedHttp?: HttpClient;
  readonly shortenerHttp?: HttpClient;
  readonly webhookHttp?: HttpClient;
  readonly metadataHttp?: HttpClient;
  readonly rateLimits?: RateLimits;
  readonly trustCloudflareIp?: boolean;
  readonly accessExemptAgentAuth?: boolean;
  readonly accessSignUp?: boolean;
  readonly mailer?: Mailer | null;
  readonly broker?: BrokerClient;
  // The broker's own login, so a missing grant fails the test. Without it the broker only answers ping.
  readonly brokerDb?: Database;
  readonly brokerClock?: () => Temporal.Instant;
}

export interface TestInstance {
  readonly app: Hono;
  readonly deps: HttpDeps;
  readonly routes: readonly BoundRoute[];
  readonly broker: BrokerClient;
}

const nowhere = {
  request: () => Promise.reject(new Error('no outside calls in this test')),
  fetch: () => Promise.reject(new Error('no outside calls in this test')),
} satisfies HttpClient;

export function createTestInstance({
  db,
  keys = deriveHttpKeys(randomBytes(32)),
  keyring = createKeyring(new Map([[1, randomBytes(32)]])),
  providers = createProviderRegistry([], [], () => ({}) as HttpClient),
  store = createLocalStore(join(tmpdir(), `kronaut-test-${randomUUID()}`), TEST_SEALING),
  logger = pino({ level: 'silent' }),
  clock = () => Temporal.Now.instant(),
  signer = createMediaSigner({
    signingKey: randomBytes(32),
    mediaBaseUrl: new URL('https://media.example.test'),
    clock,
  }),
  staging = createStaging(NOWHERE, TEST_SEALING),
  exportFiles = exportFilesIn(NOWHERE, TEST_SEALING),
  deletionLog = deletionLogIn(NOWHERE, logger),
  cronTasks = [],
  instanceAdmins = [],
  access,
  feedHttp,
  shortenerHttp = nowhere,
  webhookHttp = nowhere,
  metadataHttp,
  rateLimits = UNLIMITED,
  trustCloudflareIp = false,
  accessExemptAgentAuth = false,
  accessSignUp = false,
  mailer = null,
  brokerDb,
  brokerClock = clock,
  broker = createBrokerClient(
    inProcess(
      createDispatch(
        brokerDb === undefined
          ? { ping: async () => ({ version: 'test' }) }
          : brokerHandlers({
              db: brokerDb,
              keyring,
              providers,
              publicBaseUrl: BASE,
              logger,
              now: brokerClock,
              webhookHttp,
              shortenerHttp,
              files: testFiles({ store }),
            }),
        logger,
      ),
    ),
  ),
}: TestInstanceOptions): TestInstance {
  const deps: HttpDeps = {
    db,
    keys,
    logger,
    clock,
    publicBaseUrl: BASE,
    instanceAdmins,
    readiness: async () => true,
    ...API_SIGN_IN,
    routeBodyLimits: API_BODY_LIMITS,
    rateLimits,
    trustCloudflareIp,
    accessExemptAgentAuth,
    accessSignUp,
    ...(access === undefined ? {} : { access }),
  };
  const routes = apiRoutes({
    http: deps,
    ...{
      store,
      signer,
      staging,
      exportFiles,
      deletionLog,
      providers,
      cronTasks,
      feedHttp,
    },
    metadataHttp,
    mailer,
    broker,
  });
  return { app: createHttpApp(deps, routes), deps, routes, broker };
}

export async function openTransactions(db: Database): Promise<number> {
  return await db.withActor({ kind: 'system' }, async (trx) => {
    const result = await sql<{ n: number }>`
      select count(*)::int as n from pg_stat_activity
       where usename = current_user and pid <> pg_backend_pid() and xact_start is not null
    `.execute(trx);
    return result.rows[0]?.n ?? -1;
  });
}

export async function createTestUser(db: Database, label: string): Promise<string> {
  const hash = await hashPassword(PASSWORD);
  return await db.withActor({ kind: 'system' }, async (trx) => {
    const result = await sql<{ id: string }>`
      select auth_create_user(${`${label}@example.test`}, ${`${label}@example.test`},
                              ${label}, ${hash}, 'en') as id
    `.execute(trx);
    return result.rows[0]?.id ?? '';
  });
}

export async function loginAs(app: Hono, label: string): Promise<{ readonly cookie: string }> {
  const response = await app.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${label}@example.test`, password: PASSWORD }),
  });
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return { cookie: header?.split(';')[0] ?? '' };
}

export interface TestRequest {
  readonly method: 'POST' | 'GET' | 'PATCH' | 'PUT' | 'DELETE';
  readonly url: string;
  readonly body?: unknown;
  readonly key?: string | undefined;
}

export async function requestAs(
  app: Hono,
  auth: Auth,
  { method, url, body, key = randomUUID() }: TestRequest,
): Promise<Response> {
  const headers: Record<string, string> =
    'cookie' in auth
      ? { cookie: auth.cookie, origin: BASE }
      : { authorization: `Bearer ${auth.bearer}` };
  if (method !== 'GET') headers['idempotency-key'] = key;
  if (body === undefined) return await app.request(url, { method, headers });
  if (body instanceof Uint8Array) {
    headers['content-type'] = 'application/octet-stream';
    return await app.request(url, { method, headers, body: body as Uint8Array<ArrayBuffer> });
  }
  headers['content-type'] = 'application/json';
  return await app.request(url, { method, headers, body: JSON.stringify(body) });
}

export async function errorOf(response: Response): Promise<ErrorResponse['error']> {
  return ((await response.json()) as ErrorResponse).error;
}

export async function expectError(
  response: Response,
  status: number,
  code: string,
): Promise<ErrorResponse['error']> {
  expect(response.status).toBe(status);
  const error = await errorOf(response);
  expect(error.code).toBe(code);
  return error;
}

export interface TestGrant {
  readonly workspaceId: string;
  readonly sponsorUserId: string;
  readonly scopes: readonly string[];
  readonly restricted?: boolean;
}

export function randomGrantToken(): string {
  return `kro_${randomBytes(8).toString('hex')}_${randomBytes(24).toString('base64url')}`;
}

export function grantKeyId(token: string): string {
  return token.split('_')[1] ?? '';
}

export async function insertTestGrant(
  trx: TenantDb,
  key: Uint8Array,
  token: string,
  grant: TestGrant,
): Promise<string> {
  const { id } = await trx
    .insertInto('access_grants')
    .values({
      workspace_id: grant.workspaceId,
      kind: 'api_key',
      name: 'Agent',
      sponsor_user_id: grant.sponsorUserId,
      scopes: [...grant.scopes],
      resource_scope: grant.restricted === true ? 'restricted' : 'workspace',
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  await trx
    .insertInto('grant_tokens')
    .values({
      workspace_id: grant.workspaceId,
      grant_id: id,
      kind: 'key',
      key_id: grantKeyId(token),
      token_hash: hashGrantToken(key, token),
      hash_key_version: 1,
    })
    .execute();
  return id;
}

export async function provisionTestWorkspace(
  db: Database,
  userId: string,
  slug: string,
): Promise<string> {
  return await db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const result = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization(${slug}, ${slug}, ${slug}, 'Europe/Bratislava')
    `.execute(trx);
    return result.rows[0]?.workspace_id ?? '';
  });
}
