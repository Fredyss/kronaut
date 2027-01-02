import {
  type CoverContext,
  type CoverInput,
  type CoverLimits,
  type CoverOutcome,
  type ProviderError,
  ProviderFailure,
  type ProviderManifest,
  type ProviderRuntime,
} from '@kronaut/core';
import type { HttpClient } from '@kronaut/egress';
import { sql } from 'kysely';
import { createProviderRegistry } from '../../../base/providers/providers.ts';
import { endCoversOf } from '../../../records/video-covers/covers.ts';
import type { TestBrokerOptions } from '../../../testing/broker.ts';
import { runPublish } from '../task.ts';
import { db, fake, fixture, owner, SYSTEM, seed, workspaceId } from '../testing/harness.ts';
import type { Seeded, SeedOptions } from '../testing.ts';
import { runVerify } from '../verify/verify.ts';
import { watchCovers } from './watch.ts';

type Hook = () => unknown;

export type CoverBehaviour =
  // What the network says when it is asked about the video, so nothing is sent.
  | { readonly asked: CoverOutcome | ProviderError; readonly before?: Hook }
  | {
      readonly answered: CoverOutcome | ProviderError | Error;
      // Between the claim and the last checks.
      readonly before?: Hook;
      readonly during?: Hook;
    };

const PICTURE = new TextEncoder().encode('the cover');

const isOutcome = (value: CoverOutcome | ProviderError): value is CoverOutcome =>
  ['set', 'processing', 'no_video', 'refused'].includes(value.kind);

function say(value: CoverOutcome | ProviderError | Error): CoverOutcome {
  if (value instanceof Error) throw value;
  if (isOutcome(value)) return value;
  throw new ProviderFailure(value);
}

interface CoverNetwork {
  readonly script: CoverBehaviour[];
  readonly calls: CoverInput<unknown>[];
  // How often the picture went out.
  sent: number;
}

const VIDEO_TYPE = {
  mimes: ['video/mp4'],
  maxBytes: 1_000_000,
  minDurationMs: 1,
  maxDurationMs: 1_000_000,
  cover: { mimes: ['image/png'], maxBytes: 1_000_000, shows: [] },
} as const;

interface CoverRules {
  readonly afterwards?: boolean;
  // Other limits than the ones the video was scheduled under.
  readonly takes?: Partial<Pick<CoverLimits, 'mimes' | 'maxBytes'>>;
}

function manifestWithCovers({ afterwards, takes }: Required<CoverRules>): ProviderManifest {
  const rules = { ...VIDEO_TYPE.cover, ...takes };
  const cover = afterwards ? { ...rules, afterwards } : rules;
  const video = { ...VIDEO_TYPE, cover };
  const postTypes = fake.manifest.postTypes.map((postType) => ({
    ...postType,
    media: { ...postType.media, video },
  }));
  return {
    ...fake.manifest,
    postTypes,
    get verify() {
      return fake.manifest.verify;
    },
  };
}

type CoverNetworkOptions = Pick<TestBrokerOptions, 'stopping' | 'files'> & CoverRules;

// A network that sets the cover once the video is live, with a broker of its own over the shared database.
export function coverNetwork({
  afterwards = true,
  takes = {},
  ...options
}: CoverNetworkOptions = {}) {
  const network: CoverNetwork = { script: [], calls: [], sent: 0 };
  const setCover = async (ctx: CoverContext, input: CoverInput<unknown>) => {
    network.calls.push(input);
    const next = network.script.shift();
    if (next === undefined) throw new Error('no scripted cover answer');
    if ('asked' in next) {
      await next.before?.();
      return say(next.asked);
    }
    await ctx.picture();
    await next.before?.();
    await ctx.begin();
    network.sent++;
    await next.during?.();
    ctx.signal.throwIfAborted();
    return say(next.answered);
  };
  const runtime: ProviderRuntime = { ...fake.runtime, setCover };
  const manifest = manifestWithCovers({ afterwards, takes });
  const providers = createProviderRegistry([manifest], [runtime], () => ({}) as HttpClient);
  const deps = fixture.publishWith({ providers, ...options });
  return {
    network,
    deps,
    publish: (seeded: Seeded) => runPublish(deps, { workspaceId, id: seeded.destinationId }),
    verify: (seeded: Seeded) => runVerify(deps, { workspaceId, id: seeded.destinationId }),
    minute: async () => JSON.parse(await watchCovers(deps)) as Record<string, number>,
  };
}

export async function videoWithCover(options: SeedOptions = {}) {
  const picture = await fixture.storeImage(PICTURE);
  const { assetId, sha256, mime, bytes, aiGenerated } = picture;
  const file = await fixture.storeImage(new TextEncoder().encode('the video'));
  const video = {
    ...file,
    kind: 'video',
    mime: 'video/mp4',
    durationMs: 5000,
    cover: { assetId, sha256, mime, bytes, aiGenerated },
  };
  return { picture, seeded: await seed({ ...options, media: [video] }) };
}

export async function coverOf({ destinationId }: Seeded) {
  return await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_covers')
      .select(['state', 'reason', 'waits_for', 'doubt', 'tries', 'try_id', 'ends_as', 'told_at'])
      .select(sql<number>`round(extract(epoch from next_at - now()) / 60)::int`.as('minutes'))
      .where('destination_id', '=', destinationId)
      .executeTakeFirst(),
  );
}

export function setCoverRow({ destinationId }: Seeded, assignments: ReturnType<typeof sql>) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update destination_covers set ${assignments} where destination_id = ${destinationId}`.execute(
      trx,
    ),
  );
}

export const makeCoverDue = (seeded: Seeded) => setCoverRow(seeded, sql`next_at = now()`);

// The app's row and the broker's own record, as if the video had been sent earlier.
export async function age(seeded: Seeded, minutes: number): Promise<void> {
  const ago = sql`now() - make_interval(mins => ${minutes})`;
  await setCoverRow(seeded, sql`sent_at = ${ago}`);
  await owner.withActor(SYSTEM, (trx) =>
    sql`update destination_sends set opened_at = ${ago}, settled_at = ${ago}
         where destination_id = ${seeded.destinationId}`.execute(trx),
  );
}

export function notesOf({ destinationId }: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('notifications')
      .select(['kind', 'payload', 'post_id'])
      .where('destination_id', '=', destinationId)
      .orderBy('id')
      .execute(),
  );
}

export async function destinationState({ destinationId }: Seeded) {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select('state')
      .where('id', '=', destinationId)
      .executeTakeFirstOrThrow(),
  );
  return row.state;
}

export function stopByPerson({ destinationId }: Seeded) {
  return db.withTenant(workspaceId, SYSTEM, (trx) =>
    endCoversOf(trx, workspaceId, 'person', [destinationId]),
  );
}

// The library's file is no longer the one that was approved.
export async function damage(picture: { readonly assetId: string }): Promise<void> {
  const other = await fixture.storeImage(new TextEncoder().encode('the c0ver'));
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const taken = await trx
      .deleteFrom('media_assets')
      .where('id', '=', other.assetId)
      .returning('storage_key')
      .executeTakeFirstOrThrow();
    await trx.updateTable('media_assets').set(taken).where('id', '=', picture.assetId).execute();
  });
}
