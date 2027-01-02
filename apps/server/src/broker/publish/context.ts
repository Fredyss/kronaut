import type { CoverRef, MediaRef, PublishContext, StepEffect } from '@kronaut/core';
import type { Logger } from 'pino';
import { holdLinks, secretFreeLogger } from '../../base/broker/secrets.ts';
import { createBaseContext } from '../../base/providers/providers.ts';
import { inWorkspace } from '../../broker-steps/network/deps.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../records/original-availability/original.ts';
import { stepsFor } from '../../steps/publish/chain.ts';
import type { Begun, RunAnswer, RunInput } from './begin.ts';
import type { PublishRunDeps } from './deps.ts';
import { linkFor, MediaChanged, NoFile, readChecked } from './media.ts';
import { saveState } from './record.ts';
import { type WriteAheadRefusal, writeAhead } from './write-ahead.ts';

export class StepRefused extends Error {}

export interface RunContext {
  readonly ctx: PublishContext;
  sendId(): string | null;
  effect(): StepEffect;
  refusal(): WriteAheadRefusal | null;
  mediaFault(): RunAnswer | null;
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
    throw new NoFile('media asset is not available');
  }
  return row.storage_key;
}

function mediaFor(
  deps: PublishRunDeps,
  begun: Begun,
  links: RunInput['media'],
  { signal, logger }: { readonly signal: AbortSignal; readonly logger: Logger },
) {
  const { files } = deps;
  const { workspaceId } = begun.part;
  const { media } = begun.item;
  let room: Promise<() => void> | null = null;
  let fault: RunAnswer | null = null;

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
      await readChecked(files.store, key, cover);
    } finally {
      free?.();
    }
  }

  // Named here, because the answer to the app doesn't say why, and there the same file may be fine.
  function checked(err: unknown): never {
    if (err instanceof MediaChanged) fault = { kind: 'invalid', code: 'snapshot_invalid' };
    if (err instanceof NoFile) {
      fault = { kind: 'no_file' };
      if (err.cause !== undefined) logger.warn({ err }, 'a file of this post can’t be read');
    }
    throw err;
  }

  return {
    fault: () => fault,
    // The whole part takes its room at once, so two runs can't wait for each other halfway.
    release: () => void room?.then((free) => free()).catch(() => undefined),
    access: {
      async signedUrl(mediaId: string): Promise<string> {
        const ref = named(mediaId);
        const { id } = ref;
        try {
          const key = await storageKey(deps, workspaceId, id);
          const link = links.find((one) => one.id.toLowerCase() === id.toLowerCase());
          if (link === undefined) throw new NoFile('media has no signed link');
          if (!media.some((one) => one.id === id)) await checkCover(key, ref);
          return linkFor(files.mediaOrigin, key, link.url);
        } catch (err) {
          return checked(err);
        }
      },
      async read(mediaId: string): Promise<Uint8Array> {
        const ref = named(mediaId);
        const key = await storageKey(deps, workspaceId, ref.id).catch(checked);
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
  const logger = deps.logger.child({
    destinationId: part.destinationId,
    attemptId: begun.attemptId,
    provider: entry.manifest.id,
  });
  const { signal } = controller;
  const media = mediaFor(deps, begun, input.media, { signal, logger });
  holdLinks(begun.state);
  const ctx: PublishContext = {
    ...createBaseContext(entry, secretFreeLogger(logger), controller.signal, deps.now),
    media: media.access,
    async step(stepId) {
      const spec = steps.find((step) => step.id === stepId);
      if (spec === undefined) throw new Error(`unknown step ${stepId}`);
      if (sendId === null) controller.signal.throwIfAborted();
      if (spec.effect === 'public') await openSend();
      else if (sendId === null) effect = spec.effect;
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
    mediaFault: () => media.fault(),
    end() {
      stop.removeEventListener('abort', onStop);
      media.release();
    },
  };
}
