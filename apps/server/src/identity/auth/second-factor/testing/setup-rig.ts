import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import type { Mailer, MailMessage } from '@kronaut/egress/smtp';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  loginAs,
  PASSWORD,
  type TestInstance,
} from '../../../../base/http/testing.ts';
import { testBrokerClient } from '../../../../testing/broker.ts';
import { oneProofAtATime } from '../../proof.ts';
import { SESSION_COOKIE } from '../../session.ts';
import { codeOfSecret } from '../testing.ts';
import { type RigBroker, rigBroker } from './rig-broker.ts';

const CLI = { kind: 'cli' } as const;

export interface Setup {
  readonly secret: string;
  readonly uri: string;
  readonly setup: string;
}

export interface SetupRig {
  readonly root: Database;
  readonly db: Database;
  readonly instance: TestInstance;
  readonly broker: RigBroker;
  readonly sent: MailMessage[];
  readonly lines: string[];
  mailWorks(works: boolean): void;
  tick(duration: Temporal.DurationLike): void;
  now(): Temporal.Instant;
  // What a browser that once got this cookie would send now.
  current(cookie: string): string;
  renewed(cookie: string, response: Response): void;
  rows<T>(query: RawBuilder<T>): Promise<T[]>;
  stop(): Promise<void>;
}

export function setupRig(
  urls: Readonly<Record<'ownerUrl' | 'appUrl' | 'brokerUrl', string>>,
): SetupRig {
  const root = createDatabase({ connectionString: urls.ownerUrl });
  const db = createDatabase({ connectionString: urls.appUrl });
  const brokerDb = createDatabase({ connectionString: urls.brokerUrl });
  const sent: MailMessage[] = [];
  const lines: string[] = [];
  const renewals = new Map<string, string>();
  const current = (cookie: string): string => {
    const next = renewals.get(cookie);
    return next === undefined ? cookie : current(next);
  };
  let ahead = Temporal.Duration.from({ seconds: 0 });
  let works = true;
  const now = () => Temporal.Now.instant().add(ahead);
  const mailer: Mailer = {
    send: async (message) => {
      if (!works) return 'transient';
      sent.push(message);
      return 'sent';
    },
    close: () => undefined,
  };
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  const logger = pino({ level: 'trace' }, { write: (line: string) => void lines.push(line) });
  const broker = rigBroker(testBrokerClient(brokerDb, { keyring, logger, now }));
  const instance = createTestInstance({
    db,
    broker: broker.client,
    keyring,
    clock: now,
    mailer,
    instanceAdmins: ['instance-admin@example.test'],
    logger,
  });
  return {
    root,
    db,
    instance,
    broker,
    sent,
    lines,
    mailWorks: (value) => {
      works = value;
    },
    tick: (duration) => {
      ahead = ahead.add(duration);
    },
    now,
    current,
    renewed: (cookie, response) => {
      const next = cookieOf(response);
      if (next !== '') renewals.set(current(cookie), next);
    },
    rows: (query) => root.withActor(CLI, async (trx) => (await query.execute(trx)).rows),
    stop: async () => {
      await Promise.all([db.destroy(), brokerDb.destroy(), root.destroy()]);
    },
  };
}

export function codeFor(rig: SetupRig, secret: string, steps = 0): string {
  return codeOfSecret(secret, rig.now(), steps);
}

export function post(
  rig: SetupRig,
  path: string,
  body?: unknown,
  cookie?: string,
): Promise<Response> {
  return send(rig, { method: 'POST', path }, body, cookie);
}

export async function send(
  rig: SetupRig,
  { method, path }: { readonly method: 'POST' | 'PATCH'; readonly path: string },
  body?: unknown,
  cookie?: string,
): Promise<Response> {
  const response = await rig.instance.app.request(`${BASE}/v1/auth/${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(cookie === undefined ? {} : { cookie: rig.current(cookie), origin: BASE }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (cookie !== undefined) rig.renewed(cookie, response);
  return response;
}

export function cookieOf(response: Response): string {
  const set = response.headers.getSetCookie().find((one) => one.startsWith(`${SESSION_COOKIE}=`));
  return set?.split(';')[0] ?? '';
}

export async function withRight(rig: SetupRig, label: string) {
  const who = await newPerson(rig, label);
  const cookie = cookieOf(await openLink(rig, await mailedLink(rig, who.cookie)));
  return { ...who, first: who.cookie, cookie };
}

export async function me(rig: SetupRig, cookie: string) {
  const headers = { cookie: rig.current(cookie) };
  const response = await rig.instance.app.request(`${BASE}/v1/me`, { headers });
  if (response.status !== 200) return null;
  const body = (await response.json()) as {
    secondFactor: {
      state: string;
      totp: string;
      passkeys: { counting: number; stale: number };
      recoveryCodesLeft: number;
      needed: boolean;
      setupUntil: string | null;
    };
  };
  return body.secondFactor;
}

export async function newPerson(rig: SetupRig, label: string) {
  const id = await createTestUser(rig.db, label);
  return { id, label, ...(await loginAs(rig.instance.app, label)) };
}

export async function mailedLink(rig: SetupRig, cookie: string): Promise<string> {
  const response = await post(rig, 'setup-link', undefined, cookie);
  expect(await response.json()).toEqual({ mailed: true });
  return /#token=(\S+)/.exec(rig.sent.at(-1)?.text ?? '')?.[1] ?? '';
}

export function openLink(rig: SetupRig, token: string, password = PASSWORD): Promise<Response> {
  return post(rig, 'setup-link/open', { token, password });
}

export async function begin(rig: SetupRig, cookie: string, proof: object = {}): Promise<Setup> {
  const response = await post(rig, 'totp/start', proof, cookie);
  expect(response.status).toBe(200);
  return (await response.json()) as Setup;
}

export async function finish(rig: SetupRig, cookie: string, started: Setup): Promise<string[]> {
  const body = { setup: started.setup, code: codeFor(rig, started.secret) };
  const response = await post(rig, 'totp/confirm', body, cookie);
  expect(response.status).toBe(200);
  return ((await response.json()) as { recoveryCodes: string[] }).recoveryCodes;
}

export async function withFactor(rig: SetupRig, label: string) {
  const who = await newPerson(rig, label);
  const cookie = cookieOf(await openLink(rig, await mailedLink(rig, who.cookie)));
  const started = await begin(rig, cookie);
  const codes = await finish(rig, cookie, started);
  rig.tick({ seconds: 60 });
  return { ...who, cookie, secret: started.secret, codes };
}

export async function signIn(
  rig: SetupRig,
  label: string,
  typed: { readonly method: string; readonly code: string },
): Promise<Response> {
  const login = await post(rig, 'login', { email: `${label}@example.test`, password: PASSWORD });
  const { challenge } = (await login.json()) as { challenge: string };
  return await post(rig, 'login/code', { challenge, ...typed });
}

export async function eventsOf(rig: SetupRig, userId: string): Promise<string[]> {
  const found = await rig.rows(sql<{ kind: string }>`
    select kind from security_events where user_id = ${userId} order by id`);
  return found.map(({ kind }) => kind);
}

export async function noticesOf(rig: SetupRig, userId: string): Promise<string[]> {
  const jobs = await rig.rows(sql<{ notice: string }>`
    select payload->>'notice' as notice from graphile_worker._private_jobs
     where payload->>'userId' = ${userId} order by id`);
  return jobs.map(({ notice }) => notice);
}

export async function whileLineIsFull(userId: string, request: () => Promise<Response>) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const line = Array.from({ length: 5 }, () => oneProofAtATime(userId, () => held));
  try {
    return await request();
  } finally {
    release();
    await Promise.all(line);
  }
}
