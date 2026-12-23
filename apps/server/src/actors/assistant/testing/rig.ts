import { randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId, type Role } from '@kronaut/core';
import { createLocalStore } from '@kronaut/media';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import { deriveHttpKeys } from '../../../base/http/pipeline/kernel.ts';
import {
  type Auth,
  BASE,
  createTestInstance,
  createTestUser,
  loginAs,
  requestAs,
  type TestInstanceOptions,
} from '../../../base/http/testing.ts';
import { cronTasks } from '../../../cron.ts';
import {
  CLI,
  db,
  keyring,
  owner,
  ownerId,
  providers,
  SYSTEM,
  startPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import type { Answer } from '../answer.ts';
import { AI_COMPANY, DATA_VERSION } from '../data-list.ts';
import type { AssistantSetup } from '../setup.ts';
import { type FakeModel, fakeAssistant, fakeModel } from './fake-model.ts';

const keys = deriveHttpKeys(randomBytes(32));
export const grantKey = keys.grant;

export interface AssistantInstance {
  readonly app: Hono;
  readonly model: FakeModel;
  readonly logs: string[];
}

export interface InstanceOptions extends Partial<AssistantSetup> {
  readonly clock?: () => Temporal.Instant;
  readonly mediaDir?: string;
}

export function instance(options: InstanceOptions = {}): AssistantInstance {
  const { clock, mediaDir, ...setup } = options;
  const logs: string[] = [];
  const model = fakeModel();
  const test: TestInstanceOptions = {
    ...{ db, keys, keyring, providers },
    instanceAdmins: ['owner@example.test'],
    cronTasks: cronTasks(false),
    logger: pino({ level: 'trace' }, { write: (line: string) => logs.push(line) }),
    assistant: fakeAssistant(model, setup),
    ...(clock === undefined ? {} : { clock }),
    ...(mediaDir === undefined ? {} : { store: createLocalStore(mediaDir) }),
  };
  return { app: createTestInstance(test).app, model, logs };
}

export let ownerCookie: Auth;

export async function optIn(workspace: string = workspaceId): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('assistant_settings')
      .values({
        workspace_id: workspace,
        company: AI_COMPANY,
        data_version: DATA_VERSION,
        enabled_by_user_id: ownerId,
        enabled_at: new Date(),
      })
      .onConflict((conflict) => conflict.doNothing())
      .execute(),
  );
}

export async function startAssistant(test: Parameters<typeof startPosts>[0]): Promise<void> {
  await startPosts(test);
  await optIn();
  ownerCookie = await loginAs(instance().app, 'owner');
}

export interface TestMember {
  readonly id: string;
  readonly auth: Auth;
}

export interface MemberOptions {
  readonly role?: Role;
  readonly onlyChannels?: readonly string[];
  readonly workspace?: string;
}

export async function member(label: string, options: MemberOptions = {}): Promise<TestMember> {
  const { role = 'editor', onlyChannels, workspace = workspaceId } = options;
  const id = await createTestUser(db, label);
  await owner.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values({
        workspace_id: workspace,
        user_id: id,
        role,
        resource_scope: onlyChannels === undefined ? 'workspace' : 'restricted',
      })
      .execute();
    for (const channel of onlyChannels ?? []) {
      await trx
        .insertInto('access_scopes')
        .values({
          workspace_id: workspace,
          user_id: id,
          social_account_id: decodePublicId('socialAccount', channel) ?? '',
        })
        .execute();
    }
  });
  return { id, auth: await loginAs(instance().app, label) };
}

export interface Ask {
  readonly auth?: Auth;
  readonly key?: string;
  readonly workspace?: string;
}

function post(app: Hono, path: string, body: object, ask: Ask): Promise<Response> {
  const workspace = encodePublicId('workspace', ask.workspace ?? workspaceId);
  return requestAs(app, ask.auth ?? ownerCookie, {
    method: 'POST',
    url: `${BASE}/v1/workspaces/${workspace}/assistant/${path}`,
    body,
    key: ask.key ?? randomUUID(),
  });
}

export function brief(channelIds: readonly string[], change: object = {}) {
  return { brief: 'Write about the new menu.', channelIds, mediaIds: [], posts: 1, ...change };
}

export function propose({ app }: AssistantInstance, body: object, ask: Ask = {}) {
  return post(app, 'proposals', body, ask);
}

export function rewrite({ app }: AssistantInstance, body: object, ask: Ask = {}) {
  return post(app, 'rewrites', body, ask);
}

export async function answerOf(response: Response): Promise<Answer> {
  const body = await response.json();
  expect(body, JSON.stringify(body)).toHaveProperty('status');
  expect(response.status).toBe(200);
  return body as Answer;
}

export async function detailOf(response: Response) {
  const { error } = (await response.json()) as {
    error: { code: string; details?: { path: string; code: string }[] };
  };
  const [detail] = error.details ?? [];
  return [response.status, detail?.path, detail?.code];
}

export function monthKey(now: Temporal.Instant = Temporal.Now.instant()): string {
  return `app:assistant:${now.toString().slice(0, 7)}`;
}

export async function spent(key: string = monthKey()): Promise<number | null> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('rate_buckets').select('tokens').where('key', '=', key).executeTakeFirst(),
  );
  return row === undefined ? null : Number(row.tokens);
}

export function runs() {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('assistant_runs')
      .select(['id', 'user_id', 'state', 'answer', 'month', 'model', 'created_at'])
      .select(['reserved_micro_usd', 'cost_micro_usd'])
      .orderBy('created_at')
      .execute(),
  );
}

export async function forgetRuns(): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await trx.deleteFrom('assistant_runs').execute();
    await sql`delete from rate_buckets where key like 'app:assistant:%'`.execute(trx);
  });
}

export async function ageRuns(minutes: number): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('assistant_runs')
      .set({
        created_at: sql`created_at - make_interval(mins => ${minutes})`,
        ended_at: sql`ended_at - make_interval(mins => ${minutes})`,
      })
      .execute(),
  );
}
