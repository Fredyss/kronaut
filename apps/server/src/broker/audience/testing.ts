import {
  type AudienceRead,
  type AudienceReply,
  type AudienceThread,
  type ProviderError,
  ProviderFailure,
} from '@kronaut/core';
import type { HttpClient } from '@kronaut/egress';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { createProviderRegistry, type ProviderRegistry } from '../../base/providers/providers.ts';
import type { AudienceDeps } from '../../records/audience/read-task.ts';
import {
  createApp,
  createUser,
  db,
  fake,
  fixture,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import type { FixtureUrls, Seeded, SeedOptions } from '../../steps/publish/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';

type Answer = AudienceRead | ProviderError;

export interface AskedFor {
  readonly remoteId: string;
  readonly credentials: unknown;
}

// What the network answers, by the id of the post there. `during` runs while the read is on its way.
export const network = {
  answers: new Map<string, readonly Answer[]>(),
  asked: [] as AskedFor[],
  during: undefined as (() => Promise<unknown>) | undefined,
};

export const clock = { now: Temporal.Now.instant() };

let testBroker: TestBroker;
let providers: ProviderRegistry;

function registry(): ProviderRegistry {
  fake.configureAuth({ refresh: 'reusable', warnLeadMs: 0 });
  const manifest = { ...fake.manifest, audience: { capability: 'comments' } };
  return createProviderRegistry(
    [manifest],
    [
      {
        ...fake.runtime,
        readAudience: async (_ctx, { remoteId, credentials }) => {
          network.asked.push({ remoteId, credentials });
          await network.during?.();
          const [next, ...rest] = network.answers.get(remoteId) ?? [];
          if (rest.length > 0) network.answers.set(remoteId, rest);
          if (next === undefined) return { threads: [], more: false };
          if ('kind' in next) throw new ProviderFailure(next);
          return next;
        },
      },
    ],
    () => ({}) as HttpClient,
  );
}

export async function startAudience(test: FixtureUrls, slug: string): Promise<void> {
  await startHarness(test, slug);
  providers = registry();
  testBroker = startTestBroker(test.brokerUrl, {
    keyring: fixture.keyring,
    providers,
    now: () => clock.now,
  });
}

export async function stopAudience(): Promise<void> {
  await testBroker?.stop();
  await stopHarness();
}

export function audienceDeps(broker: BrokerClient = testBroker.client): AudienceDeps {
  return {
    db,
    broker,
    providers,
    logger: pino({ level: 'silent' }),
    now: () => clock.now,
  } as AudienceDeps;
}

export interface Live extends Seeded {
  readonly remoteId: string;
}

let made = 0;

// A post that is live on a channel which may read comments.
export async function live(options: SeedOptions = {}): Promise<Live> {
  const appId = await createApp(`audience-${++made}`);
  const seeded = await seed({ appId, ...options });
  const remoteId = `remote-${made}`;
  fake.script({ kind: 'publish', remoteId });
  await publish(seeded);
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('social_accounts')
      .set({ capabilities: sql`'{"comments":true}'::jsonb` })
      .where('id', '=', seeded.accountId)
      .execute(),
  );
  return { ...seeded, remoteId };
}

const WRITTEN = Temporal.Instant.from('2026-12-01T10:00:00Z');

export function reply(id: string, text = `Text of ${id}`, minute = 0, own = false): AudienceReply {
  return {
    id,
    own,
    authorId: `author-of-${id}`,
    authorName: `Name of ${id}`,
    text,
    writtenAt: WRITTEN.add({ minutes: minute }),
  };
}

export function thread(
  id: string,
  { text, minute, own, replies = [], moreReplies = false }: ThreadOptions = {},
): AudienceThread {
  return { ...reply(id, text, minute, own), replies, moreReplies };
}

interface ThreadOptions {
  readonly text?: string;
  readonly minute?: number;
  readonly own?: boolean;
  readonly replies?: readonly AudienceReply[];
  readonly moreReplies?: boolean;
}

export function all(...threads: AudienceThread[]): AudienceRead {
  return { threads, more: false };
}

export async function read(post: Live, ...answers: readonly Answer[]): Promise<string> {
  if (answers.length > 0) network.answers.set(post.remoteId, answers);
  const { destinationId } = post;
  const { outcome } = await askBroker(testBroker.client, 'audience.read', {
    workspaceId,
    destinationId,
  });
  return outcome;
}

export async function disconnect({ accountId }: Seeded): Promise<string> {
  const who = { userId: await createUser(`leaver-${++made}`), requestId: 'request' };
  const input = { workspaceId, accountId, who };
  const reply = await testBroker.client.call('channel.disconnect', input);
  return reply.kind === 'answer' ? reply.answer.result : reply.kind;
}

export function commentsOf({ destinationId }: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audience_comments')
      .select(['id', 'remote_id', 'parent_id', 'own', 'author_name', 'author_remote_id', 'body'])
      .select(['version', 'written_at', 'first_seen_at', 'seen_at', 'changed_at', 'covered_epoch'])
      .select(['done_at', 'emptied_at', 'emptied_reason'])
      .where('destination_id', '=', destinationId)
      .orderBy('first_seen_at')
      .orderBy('id')
      .execute(),
  );
}

// Text by text, with the reason in place of a text that is gone.
export async function shown(post: Seeded): Promise<(string | null)[]> {
  const rows = await commentsOf(post);
  return rows.map(({ body, emptied_reason }) => body ?? emptied_reason).sort();
}

export function stateOf({ destinationId }: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audience_reads')
      .select(['lease_id', 'last_outcome', 'next_read_at', 'last_complete_at', 'failures'])
      .select('more_on_network')
      .where('destination_id', '=', destinationId)
      .executeTakeFirst(),
  );
}

export { owner, SYSTEM, workspaceId };
