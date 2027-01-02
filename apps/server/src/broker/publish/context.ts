import type { CoverRef, MediaRef, PublishContext, StepEffect } from '@kronaut/core';
import { holdLinks, secretFreeLogger } from '../../base/broker/secrets.ts';
import { createBaseContext } from '../../base/providers/providers.ts';
import { inWorkspace } from '../../broker-steps/network/deps.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../records/original-availability/original.ts';
import { setsCoverLater } from '../../records/video-covers/covers.ts';
import { stepsFor } from '../../steps/publish/chain.ts';
import type { Begun, RunInput } from './begin.ts';
import type { PublishRunDeps } from './deps.ts';
import { linkFor, MediaChanged, readChecked } from './media.ts';
import { saveState } from './record.ts';
import { type WriteAheadRefusal, writeAhead } from './write-ahead.ts';

export class StepRefused extends Error {}

export interface RunContext {
  readonly ctx: PublishContext;
  sendId(): string | null;
  effect(): StepEffect;
  refusal(): WriteAheadRefusal | null;
  mediaChanged(): boolean;
  end(): void;
}

async function storageKey(deps: PublishRunDeps, workspaceId: string, mediaId: string) {
  const row = await inWorkspace(deps, workspaceId, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', ...ORIGINAL_COLUMNS])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', mediaId)
      .executeTakeFirst(),
  );
  if (row === undefined || originalOf(row) !== 'stored') {
    throw new Error('media asset is not available');
  }
  return row.storage_key;
}

function mediaFor(
  deps: PublishRunDeps,
  begun: Begun,
  links: RunInput['media'],
  signal: AbortSignal,
) {
  const { files } = deps;
  const { workspaceId } = begun.part;
  const { media } = begun.item;
  let room: Promise<() => void> | null = null;
  let changed = false;

  function named(mediaId: string): MediaRef | CoverRef {
    const covers = media.flatMap(({ cover }) => (cover === undefined ? [] : [cover]));
    const found = [...media, ...covers].find((one) => one.id === mediaId);
    if (found === undefined) throw new Error('media is not part of this destination');
    return found;
  }

  // A network may quietly take a frame of its own for a cover it can't fetch, so the file is read here first.
  async function checkCover(key: string, cover: CoverRef): Promise<void> {
    const free = room === null ? await files.room.take(cover.bytes, signal) : null;
    try {
      await readChecked(files.store, key, cover).catch(checked);
    } finally {
      free?.();
    }
  }

  function checked(err: unknown): never {
    if (err instanceof MediaChanged) changed = true;
    throw err;
  }

  return {
    changed: () => changed,
    // The whole part takes its room at once, so two runs can't wait for each other halfway.
    release: () => void room?.then((free) => free()).catch(() => undefined),
    access: {
      async signedUrl(mediaId: string): Promise<string> {
        const ref = named(mediaId);
        const { id } = ref;
        const key = await storageKey(deps, workspaceId, id);
        if (!media.some((one) => one.id === id)) await checkCover(key, ref);
        const link = links.find((one) => one.id.toLowerCase() === id.toLowerCase());
        // The app couldn't sign one, which says nothing about the file, so the next try may have it.
        if (link === undefined) throw new Error('media has no signed link');
        try {
          return linkFor(files.mediaOrigin, key, link.url);
        } catch (err) {
          return checked(err);
        }
      },
      async read(mediaId: string): Promise<Uint8Array> {
        const ref = named(mediaId);
        const key = await storageKey(deps, workspaceId, ref.id);
        room ??= files.room.take(
          media.reduce((sum, one) => sum + one.bytes + (one.cover?.bytes ?? 0), 0),
          signal,
        );
        await room;
        return await readChecked(files.store, key, ref).catch(checked);
      },
    },
  };
}

export function runContext(
  deps: PublishRunDeps,
  begun: Begun,
  input: RunInput,
  stop: AbortSignal,
): RunContext {
  const { content, item, part } = begun;
  const { entry } = content;
  const controller = new AbortController();
  let sendId: string | null = null;
  let opening = false;
  let effect: StepEffect = 'none';
  let refusal: WriteAheadRefusal | null = null;

  // Once a send has started the run goes on without its caller, so that the result is recorded.
  const onStop = (): void => {
    if (sendId === null && !opening) controller.abort(stop.reason);
  };
  if (stop.aborted) onStop();
  else stop.addEventListener('abort', onStop, { once: true });

  async function openSend(): Promise<void> {
    opening = true;
    try {
      const result = await writeAhead(deps, begun, sendId);
      if (result.kind === 'open') {
        sendId = result.sendId;
        return;
      }
      refusal = result.reason;
    } finally {
      opening = false;
    }
    const error = new StepRefused(`public step refused: ${refusal}`);
    controller.abort(error);
    throw error;
  }

  const steps = stepsFor(content.postType, item.role);
  const media = mediaFor(deps, begun, input.media, controller.signal);
  const laterCover = item.media.flatMap(({ cover }) =>
    cover !== undefined && setsCoverLater(content.postType) ? [cover] : [],
  );
  const logger = deps.logger.child({
    destinationId: part.destinationId,
    attemptId: begun.attemptId,
    provider: entry.manifest.id,
  });
  holdLinks(begun.state);
  const ctx: PublishContext = {
    ...createBaseContext(entry, secretFreeLogger(logger), controller.signal, deps.now),
    media: media.access,
    async step(stepId) {
      const spec = steps.find((step) => step.id === stepId);
      if (spec === undefined) throw new Error(`unknown step ${stepId}`);
      if (sendId === null) controller.signal.throwIfAborted();
      if (spec.effect === 'public') {
        // A damaged cover stops the post while nothing is public.
        if (sendId === null) for (const { id } of laterCover) await media.access.read(id);
        await openSend();
      } else if (sendId === null) effect = spec.effect;
    },
    async checkpoint(state) {
      holdLinks(state);
      await saveState(deps, begun, sendId, state);
    },
  };
  return {
    ctx,
    sendId: () => sendId,
    effect: () => (sendId === null ? effect : 'public'),
    refusal: () => refusal,
    mediaChanged: () => media.changed(),
    end() {
      stop.removeEventListener('abort', onStop);
      media.release();
    },
  };
}
